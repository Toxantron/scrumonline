<?php
// Bootstrap the application
require_once "bootstrap.php";
require_once "controllers/response.php";

// Basic security headers for all API responses
header('Content-Type: application/json');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');

// Whitelist of all controllers that may be reached through the API
$allowedControllers = ['jira', 'poll', 'session', 'statistics'];

// Parse controller and method
$controllerName = $_GET["c"] ?? "";
$method = $_GET["m"] ?? "";

// Reject anything that is not a known controller or method name before
// it is used to load a file or to invoke a method on the controller
if (!in_array($controllerName, $allowedControllers, true)
    || !preg_match('/^\w+$/', $method)) {
  http_response_code(404);
  echo json_encode(["error" => "Unknown endpoint"]);
  exit;
}

// Load controller and invoke method
$controller = include "controllers/" . $controllerName . "-controller.php";

// Only public methods declared by the controller itself may be invoked.
// This blocks inherited helpers (save, createHash, ...) and private or
// protected controller internals such as placeVote or addMember.
if (!method_exists($controller, $method)) {
  http_response_code(404);
  echo json_encode(["error" => "Unknown endpoint"]);
  exit;
}
$reflection = new ReflectionMethod($controller, $method);
if (!$reflection->isPublic()
    || $reflection->getDeclaringClass()->getName() !== get_class($controller)) {
  http_response_code(404);
  echo json_encode(["error" => "Unknown endpoint"]);
  exit;
}

try {
  // Pass both query arguments
  if (isset($_GET["id"]) && isset($_GET["mid"]))
    $result = $controller->$method($_GET["id"], $_GET["mid"]);
  // Pass only id
  else if (isset($_GET["id"]))
    $result = $controller->$method($_GET["id"]);
  // Pass no arguments
  else
    $result = $controller->$method();
} catch (GuzzleHttp\Exception\RequestException $e) {
  // Upstream service (e.g. JIRA) could not be reached or failed
  http_response_code(502);
  echo json_encode(["error" => "Upstream request failed!"]);
} catch (Exception $e) {
  // Validation and domain errors are reported as bad requests
  // instead of ending up as an opaque HTTP 500
  http_response_code(400);
  echo json_encode(["error" => $e->getMessage()]);
  exit;
} catch (Throwable $e) {
  // Programming errors such as ArgumentCountError or TypeError are not
  // Exceptions and used to escape as an opaque empty HTTP 500. Report
  // them as JSON so the client sees a meaningful error instead, and log
  // the error location so it stays visible in the server log.
  error_log("Unhandled " . get_class($e) . ": " . $e->getMessage() .
    " in " . $e->getFile() . ":" . $e->getLine());
  http_response_code(500);
  echo json_encode(["error" => $e->getMessage()]);
  exit;
}

// Return reponse as JSON if this method has a return value. Compare strictly
// so that an empty result (e.g. no active sessions) is still encoded as "[]"
// instead of being dropped like null.
if (isset($result) && $result !== null)
  echo json_encode($result);
