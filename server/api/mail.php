<?php
// Envoi des e-mails par un serveur SMTP (Gmail, IONOS…), réglé dans la configuration (smtp_*, mail_from).
declare(strict_types=1);

use PHPMailer\PHPMailer\PHPMailer;

function mail_ready(): bool
{
    $c = config();
    return ($c['smtp_host'] ?? '') !== '' && ($c['mail_from'] ?? '') !== '';
}

// Renvoie false si l'envoi échoue ; la raison est dans le journal du serveur.
function send_mail(string $to, string $subject, string $text): bool
{
    $c = config();
    $mail = new PHPMailer(true);
    try {
        $mail->isSMTP();
        $mail->Host = $c['smtp_host'];
        $mail->Port = (int) ($c['smtp_port'] ?? 587);
        $mail->Timeout = 15;
        if (($c['smtp_user'] ?? '') !== '') {
            $mail->SMTPAuth = true;
            $mail->Username = $c['smtp_user'];
            $mail->Password = $c['smtp_pass'] ?? '';
            // Avec un mot de passe, la connexion est toujours chiffrée.
            $mail->SMTPSecure = $mail->Port === 465 ? PHPMailer::ENCRYPTION_SMTPS : PHPMailer::ENCRYPTION_STARTTLS;
        }
        $mail->CharSet = PHPMailer::CHARSET_UTF8;
        $mail->setFrom($c['mail_from'], 'Piou');
        $mail->addAddress($to);
        $mail->Subject = $subject;
        $mail->Body = $text;
        return $mail->send();
    } catch (Throwable $e) {
        error_log('Piou, envoi d’e-mail impossible : ' . $e->getMessage());
        return false;
    }
}
