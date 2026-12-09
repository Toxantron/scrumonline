<?php
// bootstrap.php
use Doctrine\ORM\ORMSetup;
use Doctrine\ORM\EntityManager;
use Doctrine\Common\Proxy\AbstractProxyFactory;

require_once __DIR__ . "/../vendor/autoload.php";
require_once __DIR__ . "/config.php";

// Create a simple "default" Doctrine ORM configuration for Annotations
// (ORMSetup replaces the deprecated Doctrine\ORM\Tools\Setup class)
$config = ORMSetup::createAnnotationMetadataConfiguration(array(__DIR__."/model"), true);
$config->setAutoGenerateProxyClasses(AbstractProxyFactory::AUTOGENERATE_NEVER);
$config->setProxyDir(__DIR__ . '/proxies');

// obtaining the entity manager
$entityManager = EntityManager::create($conn, $config);

// Load models
require_once __DIR__ . "/model/member.php";
require_once __DIR__ . "/model/poll.php";
require_once __DIR__ . "/model/session.php";
require_once __DIR__ . "/model/vote.php";

/*
 * Base class for all controllers
 */
class ControllerBase
{
  protected $entityManager;

  // Configured cards sets
  public $cardSets;

  // Configured JIRA connection defaults from config.php
  public $jiraConfiguration;
  
  function __construct($entityManager, $cardSets = [])
  {
    $this->entityManager = $entityManager;
    $this->cardSets = $cardSets;
    $this->jiraConfiguration = $GLOBALS['jiraConfiguration'] ?? [];
  }
  
  // Get session by id
  protected function getSession($id)
  {
    $session = $this->entityManager->find("Session", $id);
    if($session == null)
      throw new Exception("Unknown session id!");
    return $session;
  }
  
  // Get member by id
  protected function getMember($id)
  {
    $member = $this->entityManager->find("Member", $id);
    return $member;
  }

  // Get card set of the session
  protected function getCardSet($session)
  {
    return $session->resolveCardSet($this->cardSets);
  }
  
  protected function jsonInput()
  {
    $post = file_get_contents('php://input');
    $data = json_decode($post, true);

	 return $data;
  }
  
  // Save only a single entity
  protected function save($entity)
  {
    $this->entityManager->persist($entity);
    $this->entityManager->flush();
  }
  
  // Save an array of entities
  protected function saveAll(array $entities)
  {
    foreach($entities as $entity)
    {
      $this->entityManager->persist($entity);
    }
    $this->entityManager->flush();
  }

  // Create a crypto hash for a session or member token.
  // Uses HMAC-SHA256 keyed with the application wide salt ($token_salt
  // in config.php) instead of the legacy MD5 crypt scheme with a static
  // salt, which was vulnerable to precomputed rainbow tables.
  protected function createHash($name, $password)
  {
    $salt = $GLOBALS['token_salt'] ?? 'scrumonline-default-salt';
    return hash_hmac('sha256', $name . '|' . $password, $salt);
  }

  // The cookie name of the token for a given session
  protected function tokenKey($id)
  {
    return 'session-token-' . $id;
  }

  // Make sure the caller has the necesarry token for the operation
  // $memberName indicates that a member token is sufficient for the operation
  // $privateOnly indicates that the token is only required for private sessions
  protected function verifyToken($session, $memberName = null, $privateOnly = false)
  {
    if ($this->tokenProvided($session, $memberName, $privateOnly))
      return true;

    http_response_code(403); // Return HTTP 403 FORBIDDEN
    return false;
  }

  // Check if the token for this session was present in the request
  // Return true if it was and otherwise false
  protected function tokenProvided($session, $memberName = null, $privateOnly = false)
  {
    // Token only required for private sessions and this is a public one
    if ($privateOnly && $session->getIsPrivate() == false)
      return true;

    // Everything else requires a token
    $tokenKey = $this->tokenKey($session->getId());
    if (!isset($_COOKIE[$tokenKey]))
      return false;
    
    // Verify token (constant time comparison)
    $token = $_COOKIE[$tokenKey];
    if (hash_equals($session->getToken(), $token))
      return true;

    // Alternatively compare membertoken if sufficient
    if ($memberName != null && hash_equals($this->createHash($memberName, $session->getToken()), $token))
      return true;

    // Token required but not provided
    return false;
  }
}
