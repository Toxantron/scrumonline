<?php
// Simple script to check compatibility with PHP 8.1+
echo "PHP Version: " . PHP_VERSION . "\n";
echo "PHP SAPI: " . PHP_SAPI . "\n";
echo "PDO MySQL Extension: " . (extension_loaded('pdo_mysql') ? 'Loaded' : 'Not Loaded') . "\n";
echo "MySQLi Extension: " . (extension_loaded('mysqli') ? 'Loaded' : 'Not Loaded') . "\n";
echo "JSON Extension: " . (extension_loaded('json') ? 'Loaded' : 'Not Loaded') . "\n";
echo " ctype Extension: " . (extension_loaded('ctype') ? 'Loaded' : 'Not Loaded') . "\n";

// Check for deprecated functions
$deprecated_functions = ['sizeof', 'create_function', 'each', 'magic_quotes_runtime', 'set_magic_quotes_runtime'];
foreach ($deprecated_functions as $func) {
    if (function_exists($func)) {
        echo "Deprecated function found: $func\n";
    }
}

// Check for PHP 8.1 specific compatibility
if (version_compare(PHP_VERSION, '8.1.0', '>=')) {
    echo "Compatible with PHP 8.1+\n";
} else {
    echo "Not compatible with PHP 8.1+\n";
}

echo "Compatibility check completed.\n";
?>