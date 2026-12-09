<?php
/*
 * Session controller class to handle all session related operations
 */ 
class SessionController extends ControllerBase
{
  // Get all sessions from db
  // URL: /api/session/active
  public function active()
  {
    // Create query finding all active sessions
    $query = $this->entityManager->createQuery('SELECT s.id, s.name, s.isPrivate, s.token, count(m.id) memberCount  FROM Session s LEFT JOIN s.members m WHERE s.lastAction > ?1 GROUP BY s.id');
    $query->setParameter(1, new DateTime('-1 hour'));
    $sessions = $query->getArrayResult();

    // Determine password requirement for each session
    foreach($sessions as &$session) {
      $tokenKey = $this->tokenKey($session["id"]);
      $session["requiresPassword"] = $session["isPrivate"] 
        && (!isset($_COOKIE[$tokenKey]) || $_COOKIE[$tokenKey] !== $session["token"]);
      // Remove token from the response again
      unset($session["token"]);
    }

    return $sessions;
  }
  
  // Create session with name and private flag
  // URL: /api/session/create
  public function create()
  {
    $data = $this->jsonInput();

    // Validate the submitted session properties
    $name = trim($data["name"] ?? "");
    if ($name === "" || mb_strlen($name) > 100)
      throw new Exception("Session name is required (max. 100 characters)!");

    $cardSet = $data["cardSet"] ?? null;
    if ($cardSet === null || !is_numeric($cardSet))
      throw new Exception("Unknown card set!");

    // A custom deck is stored as comma separated values on the session and
    // is marked with the sentinel index -1
    $customDeck = null;
    if ((int) $cardSet === Session::CUSTOM_CARD_SET)
    {
      $cards = Session::parseCustomDeck($data["customDeck"] ?? "");
      if (count($cards) < 2)
        throw new Exception("A custom card set needs at least two cards!");
      if (count($cards) > 20)
        throw new Exception("A custom card set is limited to 20 cards!");
      foreach ($cards as $card)
        if (mb_strlen($card) > 8)
          throw new Exception("Custom card values are limited to 8 characters!");
      $customDeck = implode(',', $cards);
    }
    elseif (!isset($this->cardSets[(int) $cardSet]))
      throw new Exception("Unknown card set!");

    $private = !empty($data["isPrivate"]);
    $password = $data["password"] ?? "";
    if ($private && $password === "")
      throw new Exception("Password is required for private sessions!");

    $session = new Session();
    $session->setName($name);
    $session->setCardSet((int) $cardSet);
    $session->setCustomDeck($customDeck);

    // Generate the access token and assign it to the session
    $session->setIsPrivate($private);
    if ($private)
      $token = $this->createHash($name, $password);
    else
      $token = $this->createHash($name, $this->randomKey());
    $session->setToken($token);
      
    $session->setLastAction(new DateTime());

    $this->save($session);
    
    $this->setCookie($session);
    
    return new NumericResponse($session->getId());
  }

  // Generate a random key for the public session token
  private function randomKey()
  {
    return bin2hex(random_bytes(8));
  }

  // Add or remove member
  // URL: /api/session/member/{id}/?{mid}
  public function member($sessionId, $memberId = 0)
  {
    $method = $_SERVER['REQUEST_METHOD'];
    if ($method == "PUT")
    {           
      return $this->addMember($sessionId);
    }
    if ($method == "DELETE")
    {
      $this->removeMember($memberId);
      return new BoolResponse(true); // Return success response
    }
  }
  
  // Add a member with this name to the session
  private function addMember($id)
  {   
    $data = $this->jsonInput();
    $name = trim($data["name"] ?? "");
    if ($name === "" || mb_strlen($name) > 100)
      throw new Exception("Member name is required (max. 100 characters)!");
    
    $session = $this->getSession($id);
    $token = $session->getToken();
    $tokenKey = $this->tokenKey($session->getId());

    // Check for existing member
    foreach($session->getMembers() as $candidate)
    {
      if($candidate->getName() == $name)
      {
        $member = $candidate;
        break;
      }  
    }

    // This blocks check different ways to be granted access
    if ($this->tokenProvided($session, $name)) {
      // The user already has the token so we do nothing and continue
    } else if(isset($_GET["token"]) && hash_equals($token, $_GET["token"])) {
      // User supplied the token
      $this->setCookie($session);
    } else if(isset($data["password"]) && hash_equals($token, $this->createHash($session->getName(), (string) $data["password"]))) {
      // Or the password
      $this->setCookie($session);
    } else if ($session->getIsPrivate() == false && !isset($member)) {
      // Tokens are only required to join private sessions,
      // but without the token the rights are restricted by a member-only token
      // unless this member already exists
      $memberToken = $this->createHash($name, $token);
      $this->setCookie($session, $memberToken);
    } else {
      // Return access forbidden otherwise
      http_response_code(403); // Return HTTP 403 FORBIDDEN
      return;
    }

    // Create new member
    if(!isset($member))
    {
      $member = new Member();
      $member->setName($name);
      $member->setSession($session);
      $session->setLastAction(new DateTime());
        
      $this->saveAll([$member, $session]);
    }

    // Set name cookie for faster login next time
    setcookie('scrum_member_name', $name, [
      'expires' => time()+60*60*24*30,
      'path' => '/',
      'secure' => $this->isSecureConnection(),
      'httponly' => true,
      'samesite' => 'Lax',
    ]);
    
    // Create response
    $result = new stdClass();
    $result->sessionId = $id;
    $result->memberId = $member->getId();
    return $result;
  }
  
  // Remove member from session
  private function removeMember($id)
  {
    // Get member and session
    $member = $this->getMember($id); 
    $session = $member->getSession();

    if (!$this->verifyToken($session, $member->getName()))
      return;

    // Get and remove member       
    $this->entityManager->remove($member);
    $this->entityManager->flush();

    // Reevaluate the current poll
    include __DIR__ .  "/session-evaluation.php";
    $poll = $session->getCurrentPoll();
    if($poll !== null && SessionEvaluation::evaluatePoll($session, $poll))
    {
      $cardSet = $this->getCardSet($session);
      SessionEvaluation::highlightVotes($session, $poll, $cardSet);
    }

    // Update session to trigger polling
    $session->setLastAction(new DateTime());
    $this->save($session);

    $this->entityManager->flush();
  }
  
  // Check if session is protected by password
  // This only returns true of the requesting user does not
  // have the token cookie
  // URL: /api/session/requiresPassword/{id}
  public function requiresPassword($id = 0)
  {
    $session = $this->getSession($id);
    $requires = $session->getIsPrivate() && !$this->tokenProvided($session);
    return new BoolResponse($requires);
  }

  // Check if member is still part of the session
  // URL: /api/session/membercheck/{id}/{mid}
  public function membercheck($sid, $mid)
  {
    try{
      $session = $this->getSession($sid);
    }
    catch(Exception $e){
      return new BoolResponse();
    }
    foreach($session->getMembers() as $member) {
      if($member->getId() == $mid) {
        return new BoolResponse(true);
      }
    }
    return new BoolResponse();
  }
  
  // Check given password for a session
  // URL: /api/session/check/{id}
  public function check($id)
  {
    $data = $this->jsonInput();
    $session = $this->getSession($id);
    $password = (string) ($data["password"] ?? "");
    $result = hash_equals($session->getToken(), $this->createHash($session->getName(), $password));

    // If the correct password was transmitted we grant the token as a reward
    if ($result)
      $this->setCookie($session);

    return new BoolResponse($result);
  }

  // Get the card set of this session
  // URL: /api/session/cardset/{id}
  public function cardset($id)
  {
    $session = $this->getSession($id);
    return $this->getCardSet($session);
  }

  // Get the card set of this session
  // URL: /api/session/cardsets
  public function cardsets()
  {
    return $this->cardSets;
  }

  // Wipe all data from the session
  // URL: /api/session/wipe/{id}
  public function wipe($id)
  {
    // Fetch session and verify token
    $session = $this->getSession($id);
    if (!$this->verifyToken($session))
      return;
    // Clear and wipe polls
    $session->setCurrentPoll(null);
    foreach($session->getPolls() as $poll)
      $this->entityManager->remove($poll);
    // Wipe all members
    foreach($session->getMembers() as $member)
      $this->entityManager->remove($member);
    $this->entityManager->flush();
    // Remove session object
    $this->entityManager->remove($session);
    $this->entityManager->flush();
  }

  // Set the token cookie for this session 
  // with additional parameters for expiration and path
  private function setCookie($session, $token = null)
  {
    $tokenKey = $this->tokenKey($session->getId());

    if ($token == null)
      $token = $session->getToken();

    // Note: this cookie must stay readable by JavaScript because the master
    // view embeds the token into the join link. SameSite=Lax still prevents
    // it from being sent along with cross-site state changing requests,
    // which is the CSRF relevant case for this cookie based API.
    setcookie($tokenKey, $token, [
      'expires' => time()+60*60*24*30,
      'path' => '/',
      'secure' => $this->isSecureConnection(),
      'httponly' => false,
      'samesite' => 'Lax',
    ]);
  }

  // Detect whether the current request is served over an encrypted channel
  private function isSecureConnection()
  {
    return (!empty($_SERVER["HTTPS"]) && $_SERVER["HTTPS"] !== "off")
      || (($_SERVER["SERVER_PORT"] ?? 0) == 443);
  }
}

return new SessionController($entityManager, $cardSets);
