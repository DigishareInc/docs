---
title: Aperçu

description: Authentifiez vos requêtes de manière sécurisée en utilisant des Jetons d'Accès Personnels ou OAuth 2.0.
icon: i-mdi-key
navigation: true
app_path: [/api-credentials]
---

L'accès sécurisé à l'API Digishare est obligatoire. Nous prenons en charge deux méthodes principales d'authentification selon vos besoins d'intégration. Toutes les requêtes API doivent être effectuées via **HTTPS** ; les appels effectués en HTTP simple échoueront.

::callout{type="info"}
La meilleure façon de s'authentifier dépend de votre cas d'utilisation. Utilisez les **Jetons (PAT)** pour les scripts simples et **OAuth 2.0** pour les applications de production.
::

## Méthodes d'Authentification

::card-group
  ::card{title="Jeton d'Accès Personnel" icon="i-mdi-key"}
  Idéal pour les scripts côté serveur, les outils CLI et les intégrations privées.
  ::
  ::card{title="OAuth 2.0 (Applications)" icon="i-mdi-medal"}
  Recommandé pour les intégrations tierces et les applications de niveau production.
  ::
::

---

## 1. Jeton d'Accès Personnel (PAT)

Les Jetons d'Accès Personnels sont essentiellement des mots de passe pour votre compte que vous pouvez utiliser pour vous authentifier auprès de l'API. Ils sont idéaux pour les intégrations rapides ou lorsque vous n'avez pas besoin d'implémenter un flux OAuth complet.

::steps

### Générez votre Jeton

  Accédez à **Paramètres Avancés > API Credentials** ou utilisez le lien direct : [https://app.digishare.ma/api-credentials](https://app.digishare.ma/api-credentials).

### Sélectionnez les Scopes

  Choisissez les permissions spécifiques que ce jeton doit avoir. Nous recommandons le "Principe du Moindre Privilège" — n'accordez que ce dont vous avez réellement besoin.

### Copiez et Sécurisez

  ::callout{type="warning" icon="i-mdi-alert"}
  Copiez le jeton immédiatement. Pour des raisons de sécurité, il ne sera **plus** affiché. Si vous le perdez, vous devrez le révoquer et en générer un nouveau.
  ::
::

---

## 2. Identifiants Client OAuth 2.0

Utilisez le **Flux d'Identifiants Client** (Client Credentials Grant) pour la communication application-à-application où aucune intervention de l'utilisateur n'est requise. C'est la méthode la plus sécurisée pour les applications de production.

### Aperçu du Flux

1. **Échangez** votre `Client ID` et `Client Secret` contre un jeton d'accès.
2. **Récupérez** le jeton dans la réponse.
3. **Utilisez** le jeton dans l'en-tête `Authorization` pour tous les appels API.

### Demande de Jeton

Envoyez une requête `POST` au point de terminaison `/oauth/token`.

::api-playground
---
method: POST
url: "https://api.digishare.ma/v1/oauth/token"
headers:
  Content-Type: "application/json"
body:
  grant_type: "client_credentials"
  client_id: "VOTRE_CLIENT_ID"
  client_secret: "VOTRE_CLIENT_SECRET"
responseSample:
  token_type: "Bearer"
  expires_in: 31536000
  access_token: "eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiIsIm..."
---
::

---

::callout{type="info" icon="i-mdi-information"}
Incluez le jeton dans l'en-tête **Authorization** en tant que jeton **Bearer**.
::

### Testez votre Jeton d'Accès Personnel

Utilisez le playground ci-dessous pour récupérer votre profil utilisateur et vérifier vos identifiants.

::api-playground
---
method: GET
url: "https://api.digishare.ma/v1/user/profile"
headers:
  Authorization: "Bearer VOTRE_JETON_V1_ICI"
responseSample:
  id: 1
  name: "Jean Dupont"
  email: "jean@example.com"
  status: "actif"
---
::

---

## Sécurité et Bonnes Pratiques

::callout{type="warning"}
**N'exposez jamais vos identifiants** dans le code côté client (navigateurs/mobile). Ceux-ci ne doivent être manipulés que dans des environnements serveur sécurisés.
::

* **Rotation** : Renouvelez régulièrement vos Jetons d'Accès Personnels et vos Secrets Client.
* **Révocation** : Si un jeton est compromis, révoquez-le immédiatement via le tableau de bord.
* **Scopes** : Limitez toujours la portée des jetons aux ressources spécifiques dont ils ont besoin.
* **Limites de Débit** : Toutes les méthodes d'authentification sont soumises à nos limites de débit API.




