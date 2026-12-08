<?php
// model/member.php

use Doctrine\ORM\Mapping as ORM;

/**
 * @ORM\Entity @ORM\Table(name="members")
 **/
class Member
{
    /** @ORM\Id @ORM\Column(type="integer") @ORM\GeneratedValue **/
    protected $id;
  
    /** @ORM\Column(type="string") **/
    protected $name;
  
    /** @ORM\ManyToOne(targetEntity="Session", inversedBy="members") **/
    protected $session;
  
    /** @ORM\OneToMany(targetEntity="Vote", mappedBy="member", orphanRemoval=true) **/
    protected $votes;
  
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
  
    // Getter and setter for session field
    public function getSession()
    {
    	  return $this->session;
    }
    public function setSession($session)
    {
        $this->session = $session;
        $session->getMembers()->add($this);
    }
  
    // Getter for votes association
    public function getVotes()
    {
    	  return $this->votes;
    }
}
