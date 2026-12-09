<?php
// model/session.php

use Doctrine\ORM\Mapping as ORM;

/**
 * @ORM\Entity @ORM\Table(name="sessions", indexes = { @ORM\Index(name = "date_idx", columns = { "lastAction" }) })
 **/
class Session
{
    // Sentinel value for Session::$cardSet: the session uses a custom deck
    // stored in Session::$customDeck instead of an index into $cardSets
    const CUSTOM_CARD_SET = -1;

    /** @ORM\Id @ORM\Column(type="integer") @ORM\GeneratedValue **/
    protected $id;
  
    /** @ORM\Column(type="string") **/
    protected $name;
  
    /** @ORM\Column(type="boolean") **/
    protected $isPrivate;

    /** @ORM\Column(type="string") **/
    protected $token;

    /** @ORM\Column(type="integer") **/ 
    protected $cardSet;

    /** @ORM\Column(type="string", length=192, nullable=true) **/
    protected $customDeck;
  
    /** @ORM\Column(type="datetime") **/ 
    protected $lastAction;
    
    /** @ORM\OneToMany(targetEntity="Member", mappedBy="session", orphanRemoval=true) **/
    protected $members;
  
    /** @ORM\OneToMany(targetEntity="Poll", mappedBy="session", orphanRemoval=true) **/
    protected $polls;
  
    /** @ORM\ManyToOne(targetEntity="Poll", cascade={"remove"}) **/
    protected $currentPoll;
  
    public function getId()
    {
    	  return $this->id;
    }
  
    // Getter and setter for name field
    public function getName()
    {
    	  return $this->name;
    }
    public function setName($name)
    {
        $this->name = $name;
    }
  
    // Getter and setter for isPrivate field
    public function getIsPrivate()
    {
    	  return $this->isPrivate;
    }
    public function setIsPrivate($isPrivate)
    {
        $this->isPrivate = $isPrivate;
    }

    // Getter and setter for the token field
    public function getToken()
    {
        return $this->token;
    }
    public function setToken($token)
    {
        $this->token = $token;
    }

    // Getter and setter for cardSet field
    public function getCardSet()
    {
    	  return $this->cardSet;
    }
    public function setCardSet($cardSet)
    {
        $this->cardSet = $cardSet;
    }

    // Getter and setter for customDeck field
    public function getCustomDeck()
    {
        return $this->customDeck;
    }
    public function setCustomDeck($customDeck)
    {
        $this->customDeck = $customDeck;
    }

    // Getter and setter for lastAction field
    public function getLastAction()
    {
    	  return $this->lastAction;
    }
    public function setLastAction($lastAction)
    {
        $this->lastAction = $lastAction;
    }
  
    // Getter and setter for members association
    public function getMembers()
    {
    	  return $this->members;
    }
    
    // Getter and setter for members association
    public function getPolls()
    {
    	  return $this->polls;
    }
  
    // Getter and setter for currentPoll field
    public function getCurrentPoll()
    {
    	  return $this->currentPoll;
    }
    public function setCurrentPoll($currentPoll)
    {
        $this->currentPoll = $currentPoll;
    }

    // Parse a comma separated custom deck into a list of trimmed card values.
    // Empty entries are dropped, e.g. "1, 2,,3" becomes ['1', '2', '3'].
    public static function parseCustomDeck($deck)
    {
        $cards = array_map('trim', explode(',', (string) $deck));
        return array_values(array_filter($cards, function ($card) {
            return $card !== '';
        }));
    }

    // Resolve the card values of this session against the configured card
    // sets from config.php. Custom sessions parse their customDeck, all
    // others look up the configured set by index.
    public function resolveCardSet(array $configuredCardSets)
    {
        if ((int) $this->cardSet === self::CUSTOM_CARD_SET)
            return self::parseCustomDeck($this->customDeck);
        return $configuredCardSets[$this->cardSet] ?? [];
    }
}