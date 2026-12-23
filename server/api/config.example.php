<?php
// Copier ce fichier en server/config.ionos.php et le remplir avec la base MySQL créée dans IONOS
// (Hébergement > Bases de données). config.php n'est jamais montré aux visiteurs.
return [
    'db_host' => 'dbXXXXXXXX.hosting-data.io',
    'db_port' => 3306,
    'db_name' => 'dbsXXXXXXXX',
    'db_user' => 'dbuXXXXXXXX',
    'db_pass' => '',
    // Clé API Claude (console.anthropic.com > API keys) pour créer les semaines à partir des photos.
    'anthropic_api_key' => '',
    // Valeur de départ : ensuite, l'espace admin (#/admin) permet d'ouvrir ou fermer les inscriptions.
    'signup_open' => true,
    // Mot de passe de l'espace admin (#/admin). Vide = espace admin désactivé.
    'admin_password' => '',
    // Envoi d'e-mails (mot de passe oublié). Vide = pas d'e-mails. Gmail demande un « mot de passe d'application ».
    'smtp_host' => '',   // ex. smtp.gmail.com
    'smtp_port' => 587,
    'smtp_user' => '',
    'smtp_pass' => '',
    'mail_from' => '',   // la même adresse que smtp_user
];
