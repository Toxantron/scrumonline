<?php
// Salt used to derive session and member tokens (HMAC-SHA256).
// Set this to a unique random value for every deployment!
$token_salt = "change-me-6f14e45fceea167a5a36deddabe59ac4";

// database configuration parameters
$conn = array(
    'dbname' => 'scrum_online',
    'user' => 'root',
    'password' => 'passwd',
    'host' => 'localhost',
    'driver' => 'pdo_mysql',
    // utf8mb4 is required for card values with 4-byte characters (emoji)
    'charset' => 'utf8mb4',
);

// This is used to create the join link
$host = "https://localhost";

// Default card sets offered when creating a session. Sessions reference a
// set by index, so reordering or removing entries affects existing sessions.
// Teams that need other cards can simply define a custom deck when creating
// a session; this list is mainly for on-prem deployments that want to fix
// the available defaults.
$cardSets = [
    // Standard fibonaci like series of values
    ['1', '2', '3', '5', '8', '13', '20', '40', '100'],
    // Classic fibonacci series
    ['1', '2', '3', '5', '8', '13', '21', '34', '55', '89'],
    // T-shirt sizes
    ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    // Standard series with '?' for unclear stories
    ['1', '2', '3', '5', '8', '13', '20', '40', '?'],
    // Standard series with a coffee cup for breaks
    ['1', '2', '3', '5', '8', '13', '20', '40', '&#9749;'],
    // Standard series with a shrug for "it depends". The emoji is stored
    // literally: the numeric reference &#129335; would exceed the 8 character
    // limit for card values.
    ['1', '2', '3', '5', '8', '13', '20', '40', '🤷'],
];

// Base URL of the project documentation and source tree. It drives the
// "Learn more" link of the cookie notice and the statistics plugin source
// links on the master page. Leave it empty to hide those external links
// (the safe default for on-prem deployments and forks); set it to your own
// repository, e.g. https://github.com/your-org/scrumonline/tree/master,
// to link your fork's documentation.
$src = '';

// Active ticketing plugins of the page
$plugins = [
    // Plugin to load issues from github
    'GitHub',
    // Plugin to load issues from JIRA
    'JIRA',
    // Plugin to load issues from Gitlab
    'Gitlab'
];

// Configuration for the server side JIRA controller
$jiraConfiguration = [
    'base_url' => null,
    'issue-limit' => 15,
    'disable_jira_fields' => false,
    'username' => null,
    'password' => null,
    'project' => null,
    'jql' => null
];

//Configuration for Enable/Disable style elements
$layout_switch = [
    'enable_fork_banner' => true
];
