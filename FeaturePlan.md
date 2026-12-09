# FeaturePlan: Custom Card Sets per Session

This plan adds a **custom card deck** to sessions. Today the card sets are fixed
in `src/sample-config.php` (`$cardSets`), a session only stores the *index* of
its set, and votes store the *index of the card* inside that set. That index
churn is what forces a pull request every time someone wants a new set. The
plan lets a scrum master define an arbitrary deck when creating a session.

## Concept (read this first, every step assumes it)

Design decisions, already made — do not re-litigate them while executing a step:

1. **`Session.customDeck`**: a new nullable string column that stores a custom
   deck as comma separated card values (same format as the `$cardSets` entries
   in `src/sample-config.php`, e.g. `1,2,3,5,8,13,21,34,55,89`). Sizes are
   deliberately tight: max. **8 characters per card**, max. **20 cards per
   deck** — the API (step 2) and the create dialog (step 4) enforce the same
   limits.
2. **Sentinel index `-1`**: `Session.cardSet` is set to `-1` (constant
   `Session::CUSTOM_CARD_SET`) when the session uses `customDeck`, otherwise it
   keeps its meaning as index into `$cardSets`.
3. **Votes store the card value, not an index**: `Vote.value` changes from
   `float` to `string` and contains the card label exactly as it appears in the
   card set (`"5"`, `"?"`, `"&#9749;"`, `"L"`, ...). This removes the
   `array_flip` index mapping from the poll controller and makes all card sets
   first class citizens.
4. **Single source of truth for "which cards does this session use"**:
   `Session::resolveCardSet(array $configuredCardSets)` returns the array of
   card values for a session, either from `$cardSets[$session->cardSet]` or by
   parsing `customDeck`. All PHP code must use this instead of touching
   `$this->cardSets[$session->getCardSet()]` directly.
5. **The member page keeps its client side card rendering**: it fetches
   `/api/session/cardset/{id}` and renders the cards in the browser, so page
   rendering never touches the database. The endpoint already resolves custom
   decks through `Session::resolveCardSet` (decision 4), so custom sessions
   work there without changes.
6. **Create dialog**: the card set dropdown gets a `Custom...` entry. When it
   is selected, a text input expands inline — the same pattern as the password
   field that expands for private sessions (`#create-password-group`).

## Status

Work through the steps in order. Mark a step complete only when its
verification passed. Update this checklist in the same commit as the step.

- [ ] Step 1 — Data model: `customDeck` column, `Vote.value` as string
- [ ] Step 2 — API: accept custom deck on create, poll endpoints work on values
- [x] Step 3 — Member view: keep client side rendering, robust card handling
- [ ] Step 4 — Create dialog: custom card set editor
- [ ] Step 5 — (optional) Docs and regression pass

## Ground rules for every step (from `AGENTS.md`)

- Develop and verify **inside WSL**, not on the Windows host. The repo path is
  `/mnt/c/Development/scrumonline`. Example one-liner:
  `wsl -e bash -lc "cd /mnt/c/Development/scrumonline && php -l src/model/session.php"`
- Lint **every** changed PHP file with `php -l`.
- Run the stack with `docker compose up --build` (inside WSL), app on
  `http://localhost:8001`, phpMyAdmin on `http://localhost:8000`. Watch the
  browser console and network tab for errors.
- Tracked files use **LF** line endings. Never introduce `\r`.
- Do not commit `src/config.php`, `vendor/`, `node_modules/`, `proxies/`.
- Commit style: Conventional Commits, imperative subject, lowercase, no
  trailing period (suggested messages are given per step).
- Every step must leave the app in a working state. Steps 1 and 2 are
  deliberately behavior preserving for existing sessions.

---

## Step 1 — Data model: `customDeck` and string vote values

**Goal**: extend the entities so a session can carry a custom deck and votes
can hold card labels. After this step the app still behaves exactly as before
(votes are still card *indices*, now stored as numeric strings), which keeps
the step verifiable on its own.

**Prerequisites**: none.

**Files to change**:

- `src/model/session.php`
- `src/model/vote.php`
- `src/bootstrap.php`

### 1.1 `src/model/session.php`

Add a class constant right after the class opening brace / before `$id`:

```php
    // Sentinel value for Session::$cardSet: the session uses a custom deck
    // stored in Session::$customDeck instead of an index into $cardSets
    const CUSTOM_CARD_SET = -1;
```

Add the new column directly after the `$cardSet` property:

```php
    /** @ORM\Column(type="string", length=192, nullable=true) **/
    protected $customDeck;
```

Sizing note: the longest deck in `src/sample-config.php` is 44 characters
(`0,1/2,1,2,3,5,8,13,20,40,100,&#8734;,&#F937;`), so `192` leaves more than
a 200% buffer. It also fits the worst case the validation in step 2 allows:
20 cards x 8 characters + 19 commas = 179 characters, with all users typing
ASCII. MySQL `varchar` counts characters, not bytes, and the validation uses
`mb_strlen`, so non-ASCII cards (e.g. a literal `?`) fit as well. Keep this
number in sync with the limits in steps 2 and 4.

Add getter/setter next to the `cardSet` accessors:

```php
    // Getter and setter for customDeck field
    public function getCustomDeck()
    {
        return $this->customDeck;
    }
    public function setCustomDeck($customDeck)
    {
        $this->customDeck = $customDeck;
    }
```

Add the two shared helper methods at the end of the class. These are the only
place that knows how a card set is resolved — everything else must call them:

```php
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
```

### 1.2 `src/model/vote.php`

Change the `value` column from float to string. The value now stores the card
label itself (e.g. `"5"`, `"?"`, `"L"`), not an index into a card set:

```php
    /** @ORM\Column(type="string", length=8) **/
    protected $value;
```

(Replace the existing `/** @ORM\Column(type="float") **/` annotation.) Card
values never exceed 8 characters — the longest configured values are the
7-character HTML entities (`&#9749;`) — and longer labels would not render
legibly on a card anyway.

### 1.3 `src/bootstrap.php`

Point `ControllerBase::getCardSet()` at the new resolver so every controller
automatically supports custom decks:

```php
  // Get card set of the session
  protected function getCardSet($session)
  {
    return $session->resolveCardSet($this->cardSets);
  }
```

(Replaces the body `return $this->cardSets[$session->getCardSet()];`.)

### 1.4 Database schema

The Docker entrypoint only creates the schema on the **first** run
(`entrypoint.sh` runs `orm:schema-tool:create`). Apply the two column changes
to an existing database volume with:

```bash
wsl -e bash -lc "cd /mnt/c/Development/scrumonline && docker compose exec app-web php vendor/bin/doctrine orm:schema-tool:update --force"
```

Or throw the dev data away and let the entrypoint recreate everything:

```bash
wsl -e bash -lc "cd /mnt/c/Development/scrumonline && docker compose down -v && docker compose up --build"
```

**Note on old data**: votes created before this change contain card *indices*.
After the change they are read as card *labels*, so old polls may show e.g.
`3` instead of the card labeled `3`'s position. This is acceptable for a dev
tool; prefer a fresh database. Do not write a data migration.

### 1.5 Verify

1. `php -l` on all three changed files (WSL).
2. `docker compose up --build`, then at `http://localhost:8001`:
   - create a normal session, join as member, start a poll, vote, reveal —
     everything must work exactly as before;
   - open the master statistics panel — it must render without errors.
3. Confirm the schema: in phpMyAdmin (`http://localhost:8000`) the `sessions`
   table has a nullable `customDeck` varchar(192) column and `votes.value` is
   a varchar(8).

### 1.6 Commit

```
feat(model): add custom deck field and store vote values as strings

Sessions can now carry a comma separated customDeck and use the sentinel
cardSet index -1 for it. Vote values become the card label itself instead
of an index into the card set, which prepares value based polling for
arbitrary card sets.
```

---

## Step 2 — API: accept a custom card set, poll on values

**Goal**: `POST /api/session/create` accepts `cardSet: -1` with a
`customDeck` string, and the poll endpoints validate/store/serve **card
values** instead of indices. After this step custom sessions are fully
functional through the API (the UI still only offers the configured sets).

**Prerequisites**: Step 1 complete (entity fields, `resolveCardSet`, schema).

**Files to change**:

- `src/controllers/session-controller.php`
- `src/controllers/poll-controller.php`
- `src/controllers/user-vote.php`
- `src/controllers/session-evaluation.php`
- `src/controllers/statistics/EstimationProphet.php`
- `doc/swagger.yaml`

### 2.1 `src/controllers/session-controller.php` — `create()`

Replace the card set validation block:

```php
    $cardSet = $data["cardSet"] ?? null;
    if (!isset($this->cardSets[$cardSet]))
      throw new Exception("Unknown card set!");
```

with:

```php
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
```

Then, right after the existing `$session->setCardSet((int) $cardSet);` line,
add:

```php
    $session->setCustomDeck($customDeck);
```

(For normal sessions `$customDeck` stays `null`.)

### 2.2 `src/controllers/poll-controller.php` — `placeVote()`

Replace the index mapping with value validation. Votes now store the card
label directly:

```php
    // Set value, only cards of the session card set are valid votes.
    // The vote stores the card value itself, not an index into the card set.
    $data = $this->jsonInput();
    $cardSet = $this->getCardSet($session);
    $voteValue = (string) ($data["vote"] ?? "");
    if (!in_array($voteValue, $cardSet, true))
      throw new Exception("Invalid vote value!");
    $match->setValue($voteValue);
```

(Replaces the block containing `$indices = array_flip($cardSet);` and
`$match->setValue($indices[$voteValue]);`. Keep the existing evaluation block
below it unchanged — it already re-fetches `$cardSet` for `highlightVotes`.)

### 2.3 `src/controllers/poll-controller.php` — `vote()` completion check

`Poll.result` stays a float, but see 2.5: non-numeric card sets close with
`result = 0`. The current check `getResult() > 0` would then treat a closed
poll as still open. Change in `vote()`:

```php
    // Reject votes if poll is completed (result < 0 means the poll is open)
    if($currentPoll == null || $currentPoll->getResult() >= 0)
      throw new Exception("Can not modify non-existing or completed poll!");
```

Do **not** change the other `getResult()` comparisons (`current()` uses
`>= 0` for `flipped`, `topic()` uses `< 0` for `votable`, `close()` uses
`>= 0`); they already have the right semantics.

### 2.4 `src/controllers/poll-controller.php` — `current()` and `user-vote.php`

In `current()`, delete the line `$cardSet = $this->getCardSet($session);`
directly above the votes query (it is only used for the vote mapping), and
change the mapping call from `UserVote::fromQuery($cardSet, $vote)` to
`UserVote::fromQuery($vote)`.

In `src/controllers/user-vote.php`, drop the `$cardSet` parameter and use the
stored value directly:

```php
  // Create vote object from query object
  public static function fromQuery($entity)
  {
    $vote = new UserVote();
    $vote->id = $entity['id'];
    $vote->name = $entity['name'];
    if($entity['value'] !== null)
    {
      $vote->placed = true;
      $vote->value = $entity['value'];
      $vote->active = $entity['highlighted'];
    }
    
    return $vote;
  }
```

`master.js` already renders `vote.value` with `decodeEntities()`, so entity
coded cards like `&#9749;` keep working without JS changes.

### 2.5 `src/controllers/session-evaluation.php`

`evaluatePoll()` currently sums vote values. Card labels like `"L"` or `"?"`
are not numeric, so only average numeric votes; a poll with any non-numeric
vote closes with result `0` (which still marks it as completed, see 2.3):

```php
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
```

`highlightVotes()` keys its frequency table by card **index** today. Key it by
card **value** instead, and guard against votes whose value is no longer part
of the card set:

```php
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
```

(The rest of `highlightVotes()` and `selectLimits()` stay as they are. Note
that PHP casts numeric string array keys like `"5"` to `5` automatically, so
lookup by vote value still matches.)

### 2.6 `src/controllers/statistics/EstimationProphet.php`

It compares `$vote->getValue() == $poll->getResult()`. That worked while both
sides were indices, but with string values and result `0` for non-numeric
sets it would never match. With consensus every vote of the final poll is the
same card, so use that card as the reference instead:

```php
      // Now only look at consensus
      if (!$poll->getConsensus())
        continue;

      // Vote values are card labels now and not every card set has a
      // numeric average, so the poll result is not comparable. With
      // consensus every vote of the final poll is the same card and one
      // vote represents the result.
      $result = null;
      foreach ($poll->getVotes() as $finalVote) {
        $result = $finalVote->getValue();
        break;
      }
      if ($result === null)
        continue;

      // Compare first estimation and final results
      foreach ($firstPoll->getVotes() as $vote) {
        if ($vote->getValue() == $result) {
          // Award point to the member who was right
          $members[$vote->getMember()->getName()]++;
        }
      }
```

### 2.7 `doc/swagger.yaml`

Add the two new request fields to `definitions.Session.properties` (after
`name`):

```yaml
      cardSet:
        type: integer
        description: Index of the card set to use, or -1 for a custom deck
      customDeck:
        type: string
        description: >-
          Comma separated card values of a custom deck. Only evaluated
          when cardSet is -1.
```

### 2.8 Verify

1. `php -l` on all changed PHP files (WSL).
2. `docker compose up --build`.
3. Create a custom session via the API (WSL):

   ```bash
   wsl -e bash -lc "curl -s -i -X POST http://localhost:8001/api/session/create -H 'Content-Type: application/json' -d '{\"name\":\"custom-api\",\"cardSet\":-1,\"customDeck\":\"S,M,L,XL\"}'"
   ```

   Expect HTTP 200 and a numeric session id. Error paths must return HTTP 400
   with `{"error": ...}`: `cardSet:-1` without `customDeck`, a deck with one
   card, a deck with 21 cards, a card with 9 characters.
4. In the browser: open the new session as master (`/session/{id}`), join a
   second browser profile as member, start a poll, vote `L`. The master must
   show the card `L`, the poll must close when all members voted, and the
   revealed state (`flipped`) plus statistics panel must work.
5. Regression: create a normal session from a configured set (e.g. the
   T-shirt set), vote, reveal. Average highlighting and consensus must work.
   Place a vote with an invalid value via curl or the console
   (`fetch('/api/poll/vote/...',{method:'POST',...body:JSON.stringify({vote:'NOPE'})})`)
   and expect HTTP 400 `Invalid vote value!`.

### 2.9 Commit

```
feat(api): support custom card decks and vote by card value

Session creation accepts cardSet -1 together with a comma separated
customDeck. Poll endpoints validate and serve card values instead of
card set indices, so arbitrary decks work end to end. Poll results stay
numeric averages for numeric decks and close with 0 for non-numeric
ones; EstimationProphet compares against the consensus card instead of
the numeric result.
```

---

## Step 3 — Member view: keep client side rendering, robust card handling

**Goal**: the member page keeps its current concept: it fetches the card set
of its session from `/api/session/cardset/{id}` and renders the cards in the
browser. Page rendering must not touch the database, so nothing changes in
`src/index.php` or `src/views/member.php`. The endpoint already resolves
custom decks through `Session::resolveCardSet` (concept 4), so custom sessions
are served there without changes. The only adjustment custom decks require:
the page JS must stop addressing cards through CSS attribute selectors, which
break on arbitrary card labels (a `"` or `\` inside a value makes
`querySelectorAll` throw a `SyntaxError`), and keep direct element references
instead.

**Prerequisites**: Steps 1–2 complete (custom sessions exist and the cardset
endpoint resolves them).

**Files to change**:

- `src/js/pages/member.js`

No PHP files, no templates, no endpoints change.

### 3.1 `src/js/pages/member.js` — `loadCards()` stores the rendered element

Keep the fetch, the template rendering, the decoded labels, and the polling
start exactly as they are. Only attach the rendered card element to the card
entry, so the functions below never query the DOM by data attribute again.
Replace

```js
      // The API returns the plain card labels of the session card set
      cards = response.map(label => ({ value: label, label }));

      // Clear existing cards
      cardsContainer.innerHTML = '';

      // Render each card
      cards.forEach(card => {
        const cardElement = cloneTemplate('member-card-template');
        const cardValueElement = cardElement.querySelector('[data-role="value"]');
        const cardContainer = cardElement.querySelector('[data-role="card"]');

        if (cardValueElement && cardContainer) {
          // Set card label with decoded entities
          setText(cardValueElement, decodeEntities(card.label));

          // Store raw value in data attribute
          cardContainer.dataset.value = card.value;

          // Add click handler
          cardContainer.addEventListener('click', () => handleCardClick(card));

          cardsContainer.appendChild(cardElement);
        }
      });
```

with:

```js
      // Clear existing cards
      cardsContainer.innerHTML = '';

      // Render each card and remember its element. Custom decks allow
      // arbitrary card labels, so later code must not query the DOM by
      // data attribute.
      cards = [];
      response.forEach(label => {
        const card = { value: label, label, element: null };

        const cardElement = cloneTemplate('member-card-template');
        const cardValueElement = cardElement.querySelector('[data-role="value"]');
        const cardContainer = cardElement.querySelector('[data-role="card"]');

        if (cardValueElement && cardContainer) {
          // Set card label with decoded entities
          setText(cardValueElement, decodeEntities(card.label));

          // Store raw value in data attribute
          cardContainer.dataset.value = card.value;

          // Add click handler
          cardContainer.addEventListener('click', () => handleCardClick(card));

          card.element = cardContainer;
          cards.push(card);

          cardsContainer.appendChild(cardElement);
        }
      });
```

`handleCardClick` stays as it is (it only compares `card.value`), and the
`data-value` attribute stays on the card for styling and debugging.

### 3.2 `placeVote(card)` and `removeVote()` — use the stored element

Both functions currently re-query the DOM with
`$$('.card[data-value="' + value + '"]')`, which throws on card labels
containing `"` or `\`. Use the stored element reference instead. Replace both
functions with:

```js
  async function placeVote(card) {
    if (voting) return;

    voting = true;

    // Clear any previous error
    clearError();

    const cardElement = card.element;

    try {
      // Mark as active
      toggleClass(cardElement, 'active', true);
      // Remove confirmed class if present
      toggleClass(cardElement, 'confirmed', false);

      // Make the API request
      await post(`/api/poll/vote/${sessionId}/${memberId}`, { vote: card.value });

      // If successful, mark as confirmed
      currentCard = card;

      // A new vote replaces the previous one, so clear the selection on
      // every card before confirming this one
      cards.forEach(other => {
        toggleClass(other.element, 'active', false);
        toggleClass(other.element, 'confirmed', false);
      });
      toggleClass(cardElement, 'confirmed', true);
    } catch (error) {
      // On failure, restore UI state
      toggleClass(cardElement, 'active', false);

      // Show error
      showError(`Failed to place vote: ${error.message}`);
    } finally {
      voting = false;
    }
  }

  async function removeVote() {
    if (voting || !currentCard) return;

    voting = true;

    // Clear any previous error
    clearError();

    const cardElement = currentCard.element;

    try {
      // Mark as active during removal
      toggleClass(cardElement, 'active', true);

      // Make the API request
      await deleteRequest(`/api/poll/vote/${sessionId}/${memberId}`);

      // Clear current card
      currentCard = null;

      // Update UI for successful removal
      toggleClass(cardElement, 'active', false);
      toggleClass(cardElement, 'confirmed', false);
    } catch (error) {
      // On failure, restore UI state
      toggleClass(cardElement, 'active', false);

      // Show error
      showError(`Failed to remove vote: ${error.message}`);
    } finally {
      voting = false;
    }
  }
```

### 3.3 `resetCards()` — iterate the stored mapping

Replace `$$('.card')` with the stored mapping:

```js
  function resetCards() {
    // Clear current card
    currentCard = null;

    // Reset all card states
    cards.forEach(card => {
      toggleClass(card.element, 'active', false);
      toggleClass(card.element, 'confirmed', false);
    });
  }
```

Everything else in `member.js` (imports, `loadCards()` fetch, poller, topic
rendering, leave, membership checks) stays untouched.

### 3.4 Verify

1. No PHP changed, so there is nothing to lint; watch the browser console for
   JS errors instead.
2. `docker compose up --build`.
3. Create a custom session via the API (WSL):

   ```bash
   wsl -e bash -lc "curl -s -i -X POST http://localhost:8001/api/session/create -H 'Content-Type: application/json' -d '{\"name\":\"custom-member\",\"cardSet\":-1,\"customDeck\":\"S,M,L,XL,?,1/2\"}'"
   ```

   Join it as member in a second browser profile. The cards must render from
   the endpoint response as before: the page source still contains the empty
   cards container and the template, and the network tab shows exactly one
   request to `/api/session/cardset/{id}` on load.
4. Vote `L`, retract it, vote `?` and `1/2`; the master sees the right cards,
   the poll closes when all members voted, and reveal works (non-numeric deck
   takes the result 0 path from Step 2).
5. Attribute-selector robustness: create a second custom session whose deck
   consists of a quote and a backslash — the JSON body is
   `{"name":"quotes","cardSet":-1,"customDeck":"\",\\"}`, sendable via curl or
   from the browser console with
   `JSON.stringify({ name: 'quotes', cardSet: -1, customDeck: '",\\' })`.
   Voting on either card must work; before this step the click handler threw
   a `SyntaxError` from the attribute selector.
6. Regression: a session from a configured set (e.g. the coffee cup set with
   `&#9749;`) still renders the symbol via `decodeEntities` and votes fine; a
   removed member still redirects to `/removal`; leaving via the X button
   still works.

### 3.5 Commit

```
refactor(member): vote via stored card elements

The member page keeps its client side card set fetch, so page rendering
stays free of database access. Custom decks allow arbitrary card labels
which can break CSS attribute selectors, so voting now uses the element
reference stored on each card.
```

---

## Step 4 — Create dialog: custom card set editor

**Goal**: the card set dropdown on the home page (`/`) gets a `Custom...`
entry. Selecting it expands a text input inline — the exact same expand/collapse
pattern as the password group (`#create-password-group`) — where the master
types comma separated cards. The form submits `cardSet: -1` plus
`customDeck`.

**Prerequisites**: Steps 1–3 complete (the API accepts custom decks).

**Files to change**:

- `src/views/home.php`
- `src/js/components/create-session.js`

### 4.1 `src/views/home.php`

Add the custom entry to the dropdown menu, right after the
`<?php endforeach; ?>` of the configured sets and **before** the closing
`</ul>`:

```php
                <li>
                  <a class="selectable" href="#" data-card-set="-1">Custom...</a>
                </li>
```

Add the collapsible editor group directly **after** the whole card set
`form-group` (the one containing `#create-card-set-menu`) and **before** the
"is private" checkbox group. It mirrors `#create-password-group`:

```php
          <div class="form-group" id="create-custom-group" hidden>
            <label for="create-custom-deck">Custom cards (comma separated):</label>
            <div class="has-feedback">
              <input type="text" id="create-custom-deck" class="form-control" name="create-custom-deck" placeholder="1, 2, 3, 5, 8, 13, 21, 34, 55, 89">
              <span id="create-custom-error" class="glyphicon glyphicon-remove form-control-feedback" aria-hidden="true" hidden></span>
            </div>
          </div>
```

### 4.2 `src/js/components/create-session.js`

1. **Element references**: next to the existing `passwordGroup` /
   `passwordError` lookups add:

   ```js
   const customGroup = document.getElementById('create-custom-group');
   const customInput = document.getElementById('create-custom-deck');
   const customError = document.getElementById('create-custom-error');
   ```

2. **Expand/collapse helpers**, mirroring `showPasswordGroup` /
   `hidePasswordGroup`:

   ```js
   function showCustomGroup() {
     customGroup.hidden = false;
   }

   function hideCustomGroup() {
     customGroup.hidden = true;
   }
   ```

3. **`clearErrors()`**: add `setError(customGroup, customError, '');` after
   the password error line.

4. **Dropdown selection**: the menu items currently do
   `selectedIndex = index;` (their position in the list). That breaks now that
   the last item is the custom entry with index `-1`. Read the index from the
   markup instead — replace that line with:

   ```js
           // Update selected index (the custom entry uses -1)
           selectedIndex = parseInt(link.dataset.cardSet, 10);
           
           // The custom deck editor only expands for the custom entry
           if (selectedIndex === -1) {
             showCustomGroup();
           } else {
             hideCustomGroup();
           }
   ```

5. **Input handler**: add next to the other input listeners:

   ```js
   customInput.addEventListener('input', () => {
     clearErrors();
   });
   ```

6. **Submit validation**: after the `isPrivate && !password` check and before
   `if (!valid) return;`, add:

   ```js
       // Validate the custom deck when the custom card set is selected
       let customDeck = null;
       if (selectedIndex === -1) {
         const values = (customInput.value || '').split(',')
           .map(value => value.trim())
           .filter(value => value !== '');
         if (values.length < 2) {
           setError(customGroup, customError, 'Enter at least two cards');
           valid = false;
         } else if (values.length > 20) {
           setError(customGroup, customError, 'Enter at most 20 cards');
           valid = false;
         } else if (values.some(value => value.length > 8)) {
           setError(customGroup, customError, 'Cards are limited to 8 characters');
           valid = false;
         } else {
           customDeck = values.join(',');
         }
       }
   ```

7. **Request body**: extend the `body` object so the deck is only sent for
   custom sessions (`JSON.stringify` drops `undefined` properties):

   ```js
       const body = {
         name,
         cardSet: selectedIndex,
         isPrivate,
         password: isPrivate ? password : undefined
       };
       
       if (selectedIndex === -1) {
         body.customDeck = customDeck;
       }
   ```

### 4.3 Verify

1. `php -l src/views/home.php` (WSL). Check the browser console for JS errors.
2. `docker compose up --build`, open `http://localhost:8001`:
   - the dropdown lists all configured sets **plus** `Custom...` at the end;
   - selecting `Custom...` expands the text input, selecting a configured set
     collapses it again;
   - the initial state (first set selected, editor hidden) is unchanged.
3. Create a session named e.g. `tshirts` with `Custom...` and input
   `XXS, XS, S, M, L, XL, XXL, ?`. You are redirected to the master page.
4. Join as member (second browser profile): the member page shows exactly the
   custom cards (rendered from the cardset endpoint, Step 3). Vote `M`, master
   sees `M`, poll closes with all votes, reveal works, no numeric average is
   shown as garbage (result 0 path from Step 2).
5. Error paths: submit with one card / 21 cards / a 9-character card / empty
   input → inline client
   error, no request. Bypass the UI with curl (empty `customDeck`) → HTTP 400.
6. Regression: create a session with a **configured** set — no custom field is
   sent, everything works as before.

### 4.4 Commit

```
feat(home): add custom card set editor to create dialog

The card set dropdown gains a Custom... entry that expands an inline
text input for comma separated cards, following the same pattern as the
password field of private sessions. The form submits cardSet -1 with
the customDeck string, which the API has accepted since the custom
deck support.
```

---

## Step 5 — (optional) Docs and regression pass

**Goal**: bring the reference docs in line and do one full regression sweep.

**Prerequisites**: Steps 1–4 complete.

1. `AGENTS.md`: update the "Change map" and "Models" rows that mention the
   card set index (the session model now has `customDeck`, votes store card
   labels; the member page still fetches `session/cardset`, which now resolves
   custom decks).
2. `doc/Developer-Documentation.md` / `README.md`: grep for "card set" and
   mention the custom deck option where the configured sets are described.
3. Full regression checklist in one run:
   - create + join + vote + reveal + wipe on a configured set;
   - same on a custom set (numeric deck like `1,2,3,5,8` **and** a non-numeric
     deck like `S,M,L`);
   - private session with password; invite link with `?token=`;
   - master removes a member mid-poll (poll re-evaluation path in
     `session-controller.php` `removeMember`);
   - statistics panel renders (all five plugins);
   - JIRA/GitHub/GitLab tabs still load (untouched by this feature, sanity
     check only).
4. Commit: `docs: describe custom card sets in the feature documentation`.
