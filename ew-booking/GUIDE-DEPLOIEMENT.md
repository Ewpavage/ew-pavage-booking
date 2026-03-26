# 🏗 EW-Pavage Booking — Guide de déploiement complet

## Ce que vous obtiendrez
- URL fixe : **`ew-pavage.vercel.app`**
- Quand un client réserve → Euclides reçoit un **email avec un lien direct**
- Euclides clique → arrive directement sur la demande → **Confirmer / Refuser / Proposer autre date**

---

## ÉTAPE 1 — Créer le compte EmailJS (emails gratuits)

1. Allez sur **https://www.emailjs.com** → **Sign Up** (gratuit, 200 emails/mois)
2. Connectez-vous avec votre Gmail **ewpavage@gmail.com**

### Connecter Gmail
3. Menu gauche → **Email Services** → **Add New Service**
4. Choisissez **Gmail** → Connectez ewpavage@gmail.com → **Create Service**
5. **Notez le Service ID** (ex: `service_abc123`)

### Créer le template d'email
6. Menu gauche → **Email Templates** → **Create New Template**
7. Configurez le template comme ceci :

**Subject :**
```
🏗 Nouvelle demande EWP — {{ref}} — Devis {{devis}}
```

**To email :** `ewpavage@gmail.com`

**Content (HTML) :**
```html
<h2 style="color:#F5A623">🏗 Nouvelle demande de réservation</h2>

<table style="width:100%;border-collapse:collapse">
  <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">Référence</td><td style="padding:8px">{{ref}}</td></tr>
  <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">N° Devis</td><td style="padding:8px;color:#e07800"><strong>{{devis}}</strong></td></tr>
  <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">Client</td><td style="padding:8px">{{client_nom}}</td></tr>
  <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">Entreprise</td><td style="padding:8px">{{client_entreprise}}</td></tr>
  <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">Téléphone</td><td style="padding:8px">{{client_tel}}</td></tr>
  <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">Email</td><td style="padding:8px">{{client_email}}</td></tr>
  <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">Date souhaitée</td><td style="padding:8px"><strong>{{date_souhaite}}</strong></td></tr>
  <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">Adresse</td><td style="padding:8px">{{adresse}}</td></tr>
  <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">Surface</td><td style="padding:8px">{{surface}} m²</td></tr>
  <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">Description</td><td style="padding:8px">{{desc}}</td></tr>
</table>

<br/>
<a href="{{admin_link}}" style="display:inline-block;background:#F5A623;color:#000;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:16px;margin-top:16px">
  👉 Confirmer / Refuser cette demande
</a>

<p style="color:#888;font-size:12px;margin-top:20px">
  Ce lien vous amène directement sur la demande dans votre panneau admin.<br/>
  Vérifiez que l'offre <strong>{{devis}}</strong> est bien signée avant de confirmer.
</p>
```

8. Cliquez **Save** → **Notez le Template ID** (ex: `template_xyz456`)

### Récupérer votre clé publique
9. Menu gauche → **Account** → **General** → copiez **Public Key** (ex: `AbCdEfGhIjKlMnOp`)

---

## ÉTAPE 2 — Configurer l'app

Ouvrez le fichier `src/App.jsx` et remplissez les 3 valeurs en haut :

```javascript
const EMAIL_CONFIG = {
  serviceId:  "service_abc123",      // ← votre Service ID
  templateId: "template_xyz456",     // ← votre Template ID
  publicKey:  "AbCdEfGhIjKlMnOp",   // ← votre Public Key
  adminEmail: "ewpavage@gmail.com",  // déjà correct
  adminName:  "Euclides",            // déjà correct
  siteUrl:    "https://ew-pavage.vercel.app",  // à corriger après déploiement
};
```

---

## ÉTAPE 3 — Déployer sur Vercel

### Créer un compte GitHub
1. **https://github.com** → Sign Up (utilisez ewpavage@gmail.com)
2. **+** → New repository → nom : `ew-pavage-booking` → Create

### Uploader les fichiers
3. Sur le dépôt → **uploading an existing file**
4. Glissez **tout le contenu du dossier** `ew-pavage-booking` (package.json, src/, public/)
5. **Commit changes**

### Déployer sur Vercel
6. **https://vercel.com** → Sign Up with GitHub
7. **Add New Project** → importez `ew-pavage-booking`
8. Framework : **Create React App**
9. **Deploy** → attendez 2-3 minutes ✅

### Mettre à jour l'URL dans l'app
10. Copiez votre URL Vercel (ex: `ew-pavage-booking.vercel.app`)
11. Dans `src/App.jsx` remplacez `siteUrl` par votre vraie URL
12. Commitez → Vercel redéploie automatiquement

---

## Comment ça fonctionne ensuite

### Quand un client réserve :
1. Il remplit le formulaire sur votre site
2. Vous recevez un email à **ewpavage@gmail.com** avec :
   - Toutes les infos du client
   - Le numéro de devis
   - La date souhaitée
   - **Un bouton orange "Confirmer / Refuser"**

### Quand vous cliquez sur le bouton :
1. Vous arrivez sur la page admin → PIN **1234**
2. La demande s'ouvre automatiquement (mise en évidence)
3. Vous avez 3 options :
   - ✅ **Confirmer** — fixez début + fin → dates bloquées automatiquement
   - 📅 **Proposer autre date** — suggérez une autre date au client
   - ❌ **Refuser** — demande annulée

---

## Récapitulatif des codes PIN

| Personne  | PIN  |
|-----------|------|
| Euclides  | 1234 |

---

## Résumé des fichiers à uploader sur GitHub

```
ew-pavage-booking/
├── package.json
├── public/
│   └── index.html
└── src/
    ├── App.jsx      ← modifier les 3 valeurs EmailJS ici
    └── index.js
```

*EW-Pavage SÀRL — Euclides & Wilson — Renens*
