import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();


/* -------------------------------------------------------- */
/*                      SMTP TRANSPORTER                    */
/* -------------------------------------------------------- */

/**
 * ⚙️ Utilise les variables d'environnement définies dans ton fichier .env
 * Exemple :
 * EMAIL_HOST=smtp.gmail.com
 * EMAIL_PORT=587
 * EMAIL_USER=tonemail@gmail.com
 * EMAIL_PASS=tonmotdepasse
 */
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

/**
 * Vérifie la configuration SMTP au démarrage du serveur
 */
transporter.verify((error) => {
  if (error) {
    console.error("❌ Erreur SMTP:", error);
  } else {
    console.log("✅ Serveur mail prêt à envoyer des e-mails");
  }
});


/* -------------------------------------------------------- */
/*              EMAIL DE VÉRIFICATION VENDEUR               */
/* -------------------------------------------------------- */

export const sendVerificationEmail = async (
  email: string,
  name: string,
  verifyUrl: string
) => {
  const mailOptions = {
    from: `"Comu Support" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "Vérifie ton compte vendeur 🛍️",
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; background: #f8f8f8;">
        <div style="max-width: 600px; margin: auto; background: #fff; border-radius: 10px; padding: 20px;">
          <h2 style="color: #333;">
            Bienvenue ${name} 👋
          </h2>

          <p>Merci de t’être inscrit en tant que vendeur sur <strong>Comu</strong>.</p>

          <p>
            Pour activer ton compte et commencer à vendre, clique sur le bouton
            ci-dessous :
          </p>

          <a
            href="${verifyUrl}"
            style="
              display: inline-block;
              padding: 12px 24px;
              background: #f97316;
              color: #fff;
              border-radius: 6px;
              text-decoration: none;
              font-weight: bold;
            "
          >
            Vérifier mon compte
          </a>

          <p style="margin-top: 20px;">
            Si tu n’es pas à l’origine de cette inscription, ignore simplement cet e-mail.
          </p>

          <hr />

          <p style="font-size: 12px; color: #888;">
            © ${new Date().getFullYear()} Comu — Tous droits réservés
          </p>
        </div>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`📨 E-mail de vérification envoyé à ${email}`);
  } catch (error) {
    console.error("❌ Erreur lors de l’envoi du mail de vérification:", error);
    throw new Error("EMAIL_SEND_FAILED");
  }
};

/* -------------------------------------------------------- */
/*               EMAIL GÉNÉRIQUE (UTILITAIRE)               */
/* -------------------------------------------------------- */

export const sendGenericEmail = async (
  to: string,
  subject: string,
  html: string
) => {
  try {
    await transporter.sendMail({
      from: `"Comu" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });

    console.log(`✅ E-mail envoyé à ${to}`);
  } catch (error) {
    console.error("❌ Erreur lors de l’envoi d’un e-mail:", error);
    throw new Error("EMAIL_SEND_FAILED");
  }
};