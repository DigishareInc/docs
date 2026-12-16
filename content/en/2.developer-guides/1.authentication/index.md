---
title: Overview

description: Securely authenticate your requests using Personal Access Tokens or OAuth 2.0.
icon: i-mdi-key
navigation: true
app_path: [/api-credentials]
---

Secure access to the Digishare API is mandatory. We support two primary methods of authentication depending on your integration needs. All API requests must be made over **HTTPS**; calls made over plain HTTP will fail.

::callout{type="info"}
The best way to authenticate depends on your use case. Use **PATs** for simple scripts and **OAuth 2.0** for production applications.
::

## Authentication Methods

::card-group
  ::card{title="Personal Access Token" icon="i-mdi-key"}
  Ideal for server-side scripts, CLI tools, and private integrations.
  ::
  ::card{title="OAuth 2.0 (Apps)" icon="i-mdi-medal"}
  Recommended for third-party integrations and production-grade applications.
  ::
::

---

## 1. Personal Access Token (PAT)

Personal Access Tokens are essentially passwords for your account that you can use to authenticate with the API. They are ideal for quick integrations or when you don't need to implement a full OAuth flow.

::steps

### Generate your Token

  Navigate to **Advanced Settings > API Credentials** or use the direct link: [https://app.digishare.ma/api-credentials](https://app.digishare.ma/api-credentials).

### Select Scopes

  Choose the specific permissions this token should have. We recommend the "Principle of Least Privilege"—only grant what you actually need.

### Copy & Secure

  ::callout{type="warning" icon="i-mdi-alert"}
  Copy the token immediately. For security reasons, it will **not** be shown again. If you lose it, you will need to revoke it and generate a new one.
  ::
::

---

## 2. OAuth 2.0 Client Credentials

Use the **Client Credentials Grant** for app-to-app communication where no user intervention is required. This is the most secure method for production applications.

### Flow Overview

1. **Exchange** your `Client ID` and `Client Secret` for an access token.
2. **Retrieve** the token from the response.
3. **Use** the token in the `Authorization` header for all API calls.

### Token Request

Send a `POST` request to the `/oauth/token` endpoint.

::api-playground
---
method: POST
url: "https://api.digishare.ma/v1/oauth/token"
headers:
  Content-Type: "application/json"
body:
  grant_type: "client_credentials"
  client_id: "YOUR_CLIENT_ID"
  client_secret: "YOUR_CLIENT_SECRET"
responseSample:
  token_type: "Bearer"
  expires_in: 31536000
  access_token: "eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiIsIm..."
---
::

---

::callout{type="info" icon="i-mdi-information"}
Include the token in the **Authorization** header as a **Bearer** token.
::

### Test your Personal Access Token

Use the playground below to fetch your user profile and verify your credentials.

::api-playground
---
method: GET
url: "https://api.digishare.ma/v1/user/profile"
headers:
  Authorization: "Bearer YOUR_TOKEN_HERE"
responseSample:
  id: 1
  name: "John Doe"
  email: "john@example.com"
  status: "active"
---
::

---

## Security & Best Practices

::callout{type="warning"}
**Never expose credentials** in client-side code (browsers/mobile). These should only be handled in secure server-side environments.
::

* **Rotation**: Regularly rotate your Personal Access Tokens and Client Secrets.
* **Revocation**: If a token is compromised, revoke it immediately via the dashboard.
* **Scopes**: Always limit the scope of tokens to the specific resources they need to access.
* **Rate Limits**: All authentication methods are subject to our API rate limits.




