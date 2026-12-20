require('dotenv').config();

const express = require('express');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const path = require('path');

const gradeRoutes = require('./routes/grades');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const taskRoutes = require('./routes/tasks');
const studyGroupRoutes = require('./routes/studygroups');
const homeRoutes = require('./routes/home');
const marketplaceRoutes = require('./routes/marketplace');
const announcementsRoutes = require('./routes/announcements');
const tutorRoutes = require('./routes/tutors');
const seedAdmin = require('./database/seed_admin');
const { pool } = require('./config/db');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));
// Vercel sits behind a proxy; needed so secure cookies work
app.set('trust proxy', 1);

app.use(session({
  store: new pgSession({
    pool,
    tableName: 'session', // created by supabase_schema.sql
    pruneSessionInterval: false, // no background timers on serverless
  }),
  secret: process.env.SESSION_SECRET || 'studyhub-dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'lax',
  },
}));

app.use((req, res, next) => {
  res.locals.userId = req.session.userId || null;
  res.locals.userRole = req.session.user ? req.session.user.role_type : null;
  next();
});

app.use('/', gradeRoutes);
app.use('/', authRoutes);
app.use('/admin', adminRoutes);
app.use('/', taskRoutes);
app.use('/', studyGroupRoutes);
app.use('/marketplace', marketplaceRoutes);
app.use('/', homeRoutes);
app.use('/', announcementsRoutes);
app.use('/', tutorRoutes);

app.get('/', (req, res) => {
  if (req.session.userId) return res.redirect('/home');
  res.redirect('/login');
});

app.get('/login', (req, res) => {
  if (req.session.userId) return res.redirect('/home');
  res.render('login', { title: 'Log In' });
});

app.get('/register', (req, res) => {
  if (req.session.userId) return res.redirect('/profile');
  res.render('register', { title: 'Sign Up' });
});

app.get('/unauthorized', (req, res) => {
  res.status(403).render('unauthorized', { title: 'Access Denied' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`StudyHub running at http://localhost:${PORT}`);
    seedAdmin().catch(err => console.error('Admin seed failed:', err.message));
  });
}

module.exports = app;