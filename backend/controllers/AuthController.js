const User = require("../models/User")
const jwt = require("jsonwebtoken")
const crypto = require("crypto")
const { validationResult } = require("express-validator")
const nodemailer = require("nodemailer");

class AuthController {
  generateToken = (userId) => {
    return jwt.sign({ userId }, process.env.JWT_SECRET || "your-secret-key", {
      expiresIn: "7d",
    })
  }

  register = async (req, res) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation errors",
          errors: errors.array(),
        })
      }

      const { name, email, password, phone } = req.body

      const existingUser = await User.findOne({ email })
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: "User already exists with this email",
        })
      }

      const user = new User({
        name,
        email,
        password,
        phone,
        authProvider: "local",
        emailVerificationToken: crypto.randomBytes(32).toString("hex"),
      })

      await user.save()

      res.status(201).json({
        success: true,
        message: "User registered successfully",
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          authProvider: user.authProvider,
        },
      })
    } catch (error) {
      console.error("Registration error:", error)
      res.status(500).json({
        success: false,
        message: "Server error during registration",
      })
    }
  }

  login = async (req, res) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation errors",
          errors: errors.array(),
        })
      }

      const { email, password } = req.body

      const user = await User.findOne({ email }).select('+password')

      if (!user) {
        return res.status(401).json({
          success: false,
          message: "Invalid credentials",
        })
      }

      if (!user.isActive) {
        return res.status(401).json({
          success: false,
          message: "Account is deactivated",
        })
      }

      const isPasswordValid = await user.matchPassword(password)
      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          message: "Invalid credentials",
        })
      }

      user.lastLogin = new Date()
      await user.save()

      const token = this.generateToken(user._id)

      res.json({
        success: true,
        message: "Login successful",
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
          authProvider: user.authProvider,
        },
      })
    } catch (error) {
      console.error("Login error:", error)
      res.status(500).json({
        success: false,
        message: "Server error during login",
      })
    }
  }

  oauthSuccess = async (req, res) => {
    try {
      if (!req.user) {
        return res.redirect(`${process.env.CLIENT_URL}/login?error=oauth_failed`)
      }

      const token = this.generateToken(req.user._id)
      console.log("Token généré pour OAuth:", token);

      const user = req.user;
      const encodedName = encodeURIComponent(user.name || '');
      const encodedEmail = encodeURIComponent(user.email || '');
      const encodedAvatar = encodeURIComponent(user.avatar || '');
      const encodedRole = encodeURIComponent(user.role || 'client');

      const redirectBase = `${process.env.CLIENT_URL}`;
      const redirectParams = `?token=${token}&id=${user._id}&name=${encodedName}&email=${encodedEmail}&avatar=${encodedAvatar}&role=${encodedRole}`;

      res.redirect(`${redirectBase}${redirectParams}`);

    } catch (error) {
      console.error("OAuth success error:", error);
      res.redirect(`${process.env.CLIENT_URL}/login?error=oauth_error`);
    }
  }

  oauthFailure = async (req, res) => {
    res.redirect(`${process.env.CLIENT_URL}/login?error=oauth_failed`)
  }

  getMe = async (req, res) => {
    try {
      const user = await User.findById(req.user.userId).select("-password")
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        })
      }

      res.json({
        success: true,
        user,
      })
    } catch (error) {
      console.error("Get user error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // ... inside AuthController class ...

forgotPassword = async (req, res) => {
    const { email } = req.body;

    try {
      const user = await User.findOne({ email });

      if (!user) {
        return res.status(404).json({ success: false, message: "Utilisateur non trouvé" });
      }

      const resetCode = Math.floor(10000 + Math.random() * 90000);
      const expiresAt = Date.now() + 15 * 60 * 1000;

      user.verificationCode = String(resetCode); // Ensure it's stored as a string
      user.verificationCodeExpires = new Date(expiresAt);
      await user.save();

      const transporter = nodemailer.createTransport({
        service: "Gmail",
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      });

      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: email,
        subject: "Code de réinitialisation",
        text: `Votre code de réinitialisation est : ${resetCode}\nCe code expire dans 15 minutes.`,
      };

      await transporter.sendMail(mailOptions);

      res.status(200).json({ success: true, message: "Un code de réinitialisation a été envoyé à votre email." });
    } catch (error) {
      console.error("Erreur forgotPassword:", error);
      res.status(500).json({ success: false, message: "Erreur serveur lors de l'envoi du code." });
    }
}

verifyCode = async (req, res) => {
    const { email, code } = req.body;
      console.log("Received for verification:", { email, code }); // Add this

    // 1. Basic input validation
    if (!email || !code || code.length !== 5) {
        return res.status(400).json({ success: false, msg: "Email et code (5 chiffres) requis" });
    }
  
    try {
      // 2. Find the user by email
      const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+verificationCode +verificationCodeExpires');
  
      if (!user) {
        // This case should ideally not happen if a user with that email
        // successfully requested a password reset, but it's good for robustness.
        // Returning "Code invalide ou expiré" here is consistent with not
        // revealing if an email exists or not for security.
        return res.status(400).json({ success: false, msg: "Code invalide ou expiré" });
      }
  
      // 3. Check if the code has expired
      if (!user.verificationCodeExpires || Date.now() > user.verificationCodeExpires.getTime()) {
        console.log(`Expired code attempt for ${email}`);
        // Optionally, you might want to clear the expired code here to prevent reuse,
        // but for a simple "invalid or expired" message, it's not strictly necessary.
        // user.verificationCode = undefined;
        // user.verificationCodeExpires = undefined;
        // await user.save();
        return res.status(400).json({ success: false, msg: "Code invalide ou expiré" });
      }
  
      // 4. Check if the provided code matches the stored code
      if (user.verificationCode !== code) {
         console.log(`Invalid code attempt for ${email}. Expected: ${user.verificationCode}, Got: ${code}`);
         return res.status(400).json({ success: false, msg: "Code invalide ou expiré" });
      }
  
      // 5. If all checks pass, the code is valid. Clear the code and its expiration.
     
      await user.save();
  
      res.json({ success: true, msg: "Code vérifié avec succès !" });
  
    } catch (error) {
      console.error("Erreur verifyCode:", error);
      res.status(500).json({ success: false, msg: "Erreur serveur" });
    }
}


   resetPassword  = async (req, res)  => {
    const { email, newPassword, code } = req.body; // Ajouter le code ici pour validation finale

     if (!email || !newPassword || !code) {
        return res.status(400).json({ msg: "Email, nouveau mot de passe et code requis." });
     }

    try {
      const user = await User.findOne({
        email: email.toLowerCase().trim(),
        verificationCode: parseInt(code),
        verificationCodeExpires: { $gt: Date.now() } // Vérifier à nouveau l'expiration
      });

      if (!user) {
        return res.status(400).json({ msg: "Code invalide, expiré ou utilisateur non trouvé." });
      }


      user.password = newPassword;
      user.verificationCode = undefined;
      user.verificationCodeExpires = undefined;
      await user.save();

      res.json({ msg: "Mot de passe réinitialisé avec succès" });
    } catch (error) {
      console.error("Erreur resetPassword:", error);
      res.status(500).json({ msg: "Erreur serveur" });
    }
  }
}

module.exports = new AuthController()