const express = require("express");
const dotenv = require("dotenv");
const passport = require('passport');
const cors = require("cors");
const cookieParser = require("cookie-parser");
const morgan = require('morgan');
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const hpp = require("hpp");
const compression = require("compression");
const path = require("path");

const session = require("express-session");

// ⚠️ DÉCLARATION DE `app` EN PREMIER !
const app = express();

// Chargement des variables d'environnement
dotenv.config({ path: path.join(__dirname, '.env') });

// Vérification des variables critiques
if (!process.env.CLIENT_URL) {
  console.warn("CLIENT_URL non défini, utilisation de localhost:3000 par défaut");
  process.env.CLIENT_URL = "http://localhost:3000";
}

// Connexion à la base de données
const connectDB = require("./config/db");
connectDB();

// Configuration de la session (nécessaire pour Passport)
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'your_secret_key',
    resave: false,
    saveUninitialized: false,
  })
);

// Initialisation de Passport
require('./config/passport'); // Assure-toi que ce fichier exporte bien la config
app.use(passport.initialize());
app.use(passport.session());

// ===== CONFIGURATION CORS COMPLÈTE =====
const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:3000',
  'http://127.0.0.1:3000'
];

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      console.error(`Requête CORS bloquée depuis : ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['Set-Cookie'],
  maxAge: 86400
};

app.use(cors(corsOptions));

// ===== MIDDLEWARES =====
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());

if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:"]
    }
  },
  crossOriginResourcePolicy: { policy: "same-site" },
  crossOriginEmbedderPolicy: false
}));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: "Too many requests from this IP, please try again later.",
  headers: true
});
app.use("/api/", limiter);

app.use(hpp());
app.use(compression());

// ===== ROUTES =====
const loadRoute = (routePath, basePath) => {
  try {
    const router = require(`./routes/${routePath}`);
    app.use(basePath, router);
    console.log(`✅ Route chargée : ${basePath}`);
  } catch (err) {
    console.error(`❌ Erreur chargement route ${routePath}:`, err.message);
  }
};

// Charger toutes les routes après avoir initialisé `app`
loadRoute("authRoutes", "/api/auth");
loadRoute("userRoutes", "/api/users");
loadRoute("productRoutes", "/api/products");
loadRoute("cartRoutes", "/api/cart");
loadRoute("orderRoutes", "/api/orders");
loadRoute("reviewRoutes", "/api/reviews");
loadRoute("couponRoutes", "/api/coupons");
loadRoute("wishlistRoutes", "/api/wishlist");
loadRoute("notificationRoutes", "/api/notifications");
loadRoute("paymentRoutes", "/api/payments");
loadRoute("recommendationRoutes", "/api/recommendations");
loadRoute("adminAuthRoutes", "/api/admin/auth");
loadRoute("adminRoutes", "/api/admin"); // ✅ Maintenant, `app` est bien initialisé !
loadRoute("stockRoutes", "/api/stock");
loadRoute("chatRoutes", "/api/chat");
loadRoute("supplierRoutes", "/api/suppliers");

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    allowedOrigins
  });
});

// 404 handler
app.use("/api/", (req, res) => {
  res.status(404).json({ success: false, message: "Endpoint non trouvé" });
});

// Error handler
app.use(require("./middleware/errorMiddleware"));

// Gestion des erreurs non catchées
process.on("unhandledRejection", (err) => {
  console.error(`Unhandled Rejection: ${err.stack}`);
});

process.on("uncaughtException", (err) => {
  console.error(`Uncaught Exception: ${err.stack}`);
  process.exit(1);
});

// Démarrage serveur
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`
  🚀 Serveur démarré sur le port ${PORT}
  📊 Health check: http://localhost:${PORT}/api/health
  🌍 Origines autorisées: ${allowedOrigins.join(", ")}
  `);
});

// Arrêt propre
process.on("SIGTERM", () => {
  server.close(() => {
    console.log("🛑 Process terminated");
  });
});

module.exports = app;