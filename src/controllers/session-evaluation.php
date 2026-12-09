<?php 
/*
 * Shared function to evaluate sessions
 */
class SessionEvaluation
{
    // Evaluate the polls average
  public static function evaluatePoll($session, $currentPoll, $force = false)
  {
    $sum = 0;
    $numeric = true;
    $count = $currentPoll->getVotes()->count();
    
    if ($count <= 0 || $count != $session->getMembers()->count() && !$force)
      return false;
    
    foreach($currentPoll->getVotes() as $vote)
    {
      if (is_numeric($vote->getValue()))
        $sum += (float) $vote->getValue();
      else
        $numeric = false;
    }
    // Only numeric card sets have a meaningful average. Non-numeric card
    // sets (t-shirt sizes, ...) close with result 0, which still counts as
    // a completed poll for the callers.
    $currentPoll->setResult($numeric ? $sum / $count : 0); 
    $currentPoll->setEndTime(new DateTime());

    return true;
  }
  
  // Highlight highest and lowest estimate
  public static function highlightVotes($session, $currentPoll, $cardSet)
  {
    include __DIR__ . "/card-frequency.php";
    
    $votes = $currentPoll->getVotes();
    // Frequency for each card value
    $frequencies = [];
    foreach($cardSet as $card)
    {
      $frequencies[$card] = new CardFrequency($card); 
    }
    
    // Count absolute frequence
    foreach($votes as $vote)
    {
      $value = (string) $vote->getValue();
      if (isset($frequencies[$value]))
        $frequencies[$value]->count++;
    }
  
    // Determine most common vote
    foreach($frequencies as $frequency)
    {
      if(!isset($mostCommon) || $mostCommon->count < $frequency->count)
        $mostCommon = $frequency;
    }
    
    $min = 0; $max = 0;
    // Iterate over frequencies and find lowest
    foreach($frequencies as $frequency)
    {
      $min = self::selectLimits($votes, $frequency, $mostCommon);
      if($min != 0) 
        break;
    }
    // Iterate over frequencies and find highest
    foreach(array_reverse($frequencies) as $frequency)
    {
      $max = self::selectLimits($votes, $frequency, $mostCommon);
      if($max != 0)
        break;
    }
    
    $currentPoll->setConsensus($min == -1 && $max == -1);
  }
  
  // Select highest or lowest estimates -  depends on direction of loop
  private static function selectLimits($votes, $frequency, $mostCommon)
  {
    // No card at all
    if($frequency->count == 0)
      return 0;
    // This is the most common, no lowest found
    if($frequency == $mostCommon)
      return -1;
    
    foreach($votes as $vote)
    {
      if($vote->getValue() == $frequency->value)
        $vote->setHighlighted(true);
    }
    return 1;
  }
}