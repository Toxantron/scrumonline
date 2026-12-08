<?php
// model/session.php

use Doctrine\ORM\Mapping as ORM;

/**
 * @ORM\Entity @ORM\Table(name="polls")
 **/
class Poll
{
    function __construct()
    {
      $this->startTime = new DateTime();
      $this->endTime = new DateTime();  
    }
  
    /** @ORM\Id @ORM\Column(type="integer") @ORM\GeneratedValue **/
    protected $id;
  
    /** @ORM\Column(type="string") **/
    protected $topic;

    /** @ORM\Column(type="text") **/
    protected $description;

    /** @ORM\Column(type="string") **/
    protected $url;
  
    /** @ORM\Column(type="datetime") **/
    protected $startTime;
  
    /** @ORM\Column(type="datetime") **/
    protected $endTime;
  
    /** @ORM\Column(type="float") **/
    protected $result = 0;

    /** @ORM\Column(type="boolean") **/
    protected $consensus = false;
  
    /** @ORM\ManyToOne(targetEntity="Session", inversedBy="polls") **/
    protected $session;
  
    /** @ORM\OneToMany(targetEntity="Vote", mappedBy="poll") **/
    protected $votes;
  
    public function getId()
    {
        return $this->id;
    }
  
    // Getter and setter for topic field
    public function getTopic()
    {
        return $this->topic;
    }
    public function setTopic($topic)
    {
        $this->topic = $topic;
    }

    // Getter and setter for url field
    public function getUrl()
    {
        return $this->url;
    }
    public function setUrl($url)
    {
        $this->url = $url;
    }

    // Getter and setter for description field
    public function getDescription()
    {
        return $this->description;
    }
    public function setDescription($description)
    {
        $this->description = $description;
    }

    // Getter and setter for start time
    public function getStartTime()
    {
        return $this->startTime; 
    }
    public function setStartTime($startTime)
    {
        $this->startTime = $startTime;
    }

    // Getter and setter for end time
    public function getEndTime()
    {
        return $this->endTime; 
    }
    public function setEndTime($endTime)
    {
        $this->endTime = $endTime;
    }
  
  	 // Getter and setter for result field
    public function getResult()
    {
        return $this->result;
    }
    public function setResult($result)
    {
        $this->result = $result;
    }

  	 // Getter and setter for consensus field
    public function getConsensus()
    {
        return $this->consensus;
    }
    public function setConsensus($consensus)
    {
        $this->consensus = $consensus;
    }
  
    // Getter and setter for session field
    public function getSession()
    {
    	  return $this->session;
    }
    public function setSession($session)
    {
        $this->session = $session;
        $session->getPolls()->add($this);
    }
  
    // Getter and setter for votes association
    public function getVotes()
    {
    	  return $this->votes;
    }
}