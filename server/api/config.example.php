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
    // Passer à false une fois ton compte parent créé, pour que personne d'autre ne puisse s'inscrire.
    'signup_open' => true,
];
