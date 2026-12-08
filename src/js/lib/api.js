/**
 * Make a GET request
 * @param {string} url - The URL to request
 * @returns {Promise} Promise resolving to the response data
 */
export async function get(url) {
  const response = await fetch(url, {
    method: 'GET',
    credentials: 'same-origin'
  });
  
  return await handleResponse(response);
}

/**
 * Make a POST request
 * @param {string} url - The URL to request
 * @param {Object} body - The request body
 * @returns {Promise} Promise resolving to the response data
 */
export async function post(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });
  
  return await handleResponse(response);
}

/**
 * Make a PUT request
 * @param {string} url - The URL to request
 * @param {Object} body - The request body
 * @returns {Promise} Promise resolving to the response data
 */
export async function put(url, body) {
  const response = await fetch(url, {
    method: 'PUT',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });
  
  return await handleResponse(response);
}

/**
 * Make a DELETE request
 * @param {string} url - The URL to request
 * @returns {Promise} Promise resolving to the response data
 */
export async function deleteRequest(url) {
  const response = await fetch(url, {
    method: 'DELETE',
    credentials: 'same-origin'
  });
  
  return await handleResponse(response);
}

/**
 * Make a POST request with form data
 * @param {string} url - The URL to request
 * @param {Object} body - The form data
 * @returns {Promise} Promise resolving to the response data
 */
export async function postForm(url, body) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(body)) {
    formData.append(key, value);
  }
  
  const response = await fetch(url, {
    method: 'POST',
    credentials: 'same-origin',
    body: formData
  });
  
  return await handleResponse(response);
}

/**
 * Handle API response and throw errors if needed
 * @param {Response} response - The fetch response
 * @returns {Promise} Promise resolving to the response data
 * @private
 */
async function handleResponse(response) {
  const text = await response.text();
  let data;
  
  // Try to parse as JSON
  try {
    data = JSON.parse(text);
  } catch {
    // If not valid JSON, use text as is
    data = text;
  }
  
  if (!response.ok) {
    const error = new Error(data.error || `Request failed (${response.status})`);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  
  return data;
}