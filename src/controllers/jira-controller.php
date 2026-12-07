<?php

/*
 * Jira controller class to handle all Jira operations.
 *
 * The master view posts its JIRA connection details and this controller
 * proxies the request, because browsers cannot call JIRA directly (CORS).
 * That proxy is a potential SSRF vector, so the target is validated:
 * only http(s) URLs are accepted, redirects are never followed and
 * loopback, link-local (including cloud metadata) and otherwise reserved
 * addresses are blocked. Private ranges stay reachable on purpose, since
 * on-premise JIRA servers are a valid target.
 */
class JiraController extends ControllerBase
{
    // Hosts that must never be used as JIRA target
    const BLOCKED_HOSTS = ['localhost', '127.0.0.1', '169.254.169.254'];

    public function getIssues()
    {
        // Server side defaults from config.php, overridden by the posted
        // connection details of the master view
        $parameters = array_merge((array) $jiraConfiguration, (array) $_POST);

        $baseUrl = rtrim((string) ($parameters['base_url'] ?? ''), '/');
        $project = (string) ($parameters['project'] ?? '');
        $jql = (string) ($parameters['jql'] ?? '');

        // Only plain http(s) URLs are valid targets
        if (!filter_var($baseUrl, FILTER_VALIDATE_URL)
            || !preg_match('#^https?://#i', $baseUrl)) {
            http_response_code(400);
            return ["error" => "Invalid or missing JIRA base url!"];
        }

        // Refuse to proxy to localhost, link-local or other reserved targets
        if ($this->isBlockedHost(parse_url($baseUrl, PHP_URL_HOST))) {
            http_response_code(403);
            return ["error" => "JIRA base url points to a blocked address!"];
        }

        // Build the JQL query and encode it as a proper query parameter,
        // so user input cannot inject additional URL parameters
        $jqlQuery = 'project=' . $project;
        if ($jql !== '')
            $jqlQuery .= ' and ' . $jql;
        if (stripos($jqlQuery, 'order by') === false)
            $jqlQuery .= ' order by priority';

        $jiraUrl = $baseUrl . '/rest/api/2/search?' . http_build_query(['jql' => $jqlQuery]);

        $client = new GuzzleHttp\Client();
        $res = $client->request('GET', $jiraUrl, [
            'auth' => [(string) ($parameters['username'] ?? ''), (string) ($parameters['password'] ?? '')],
            // Never follow redirects, they could bypass the host checks above
            'allow_redirects' => false,
            'timeout' => 15,
        ]);
        $response = json_decode($res->getBody()->getContents(), true);
        return $response;
    }

    // Check whether a host must not be used as JIRA target. Resolves the
    // host and blocks loopback, link-local and reserved addresses while
    // keeping private (on-premise) ranges reachable.
    private function isBlockedHost($host)
    {
        if ($host === null || $host === '')
            return true;

        // Check the literal host and the resolved address
        $candidates = array_unique([$host, gethostbyname($host)]);
        foreach ($candidates as $candidate) {
            if (in_array(strtolower($candidate), self::BLOCKED_HOSTS, true))
                return true;

            if (filter_var($candidate, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4) !== false) {
                // Block loopback, link-local and other reserved IPv4 ranges
                if (filter_var($candidate, FILTER_VALIDATE_IP,
                        FILTER_FLAG_IPV4 | FILTER_FLAG_NO_RES_RANGE) === false)
                    return true;
            } elseif (filter_var($candidate, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6) !== false) {
                // Block ::1, link-local (fe80::/10) and unique-local (fc00::/7)
                if (preg_match('/^::1$|^f[cd]|^fe[89ab]/i', $candidate))
                    return true;
            } else {
                // The host could not be resolved to any address at all
                return true;
            }
        }

        return false;
    }
}

return new JiraController($entityManager);
