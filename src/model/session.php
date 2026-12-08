<?php
// model/session.php

use Doctrine\ORM\Mapping as ORM;

/**
 * @ORM\Entity @ORM\Table(name="sessions", indexes = { @ORM\Index(name = "date_idx", columns = { "lastAction" }) })
 **/
class Session
{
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
}