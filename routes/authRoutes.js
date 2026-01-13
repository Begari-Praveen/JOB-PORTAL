const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Register
router.post('/register', async (req, res) => {
    const { email, password, role } = req.body;
    try {
        // Basic validation
        if (!email || !password || !role) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        // Check if user exists
        const [existing] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            return res.status(400).json({ error: 'User already exists' });
        }

        // Insert User (Plain text password for now as per "simple" request, typically we hash)
        const [result] = await db.query('INSERT INTO users (email, password, role) VALUES (?, ?, ?)', [email, password, role]);

        // If student, create empty profile entry
        if (role === 'student') {
            await db.query('INSERT INTO students (user_id) VALUES (?)', [result.insertId]);
        }

        res.status(201).json({ message: 'Registration successful' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Login
router.post('/login', async (req, res) => {
    const { email, password, role } = req.body;
    try {
        const [users] = await db.query('SELECT * FROM users WHERE email = ? AND password = ? AND role = ?', [email, password, role]);

        if (users.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const user = users[0];
        req.session.user = user;

        let redirectUrl = '/student_dashboard.html';
        if (user.role === 'admin') {
            redirectUrl = '/admin_dashboard.html';
        }

        res.json({ message: 'Login successful', redirect: redirectUrl, user });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Logout
router.post('/logout', (req, res) => {
    req.session.destroy();
    res.json({ message: 'Logged out' });
});

// Check Session
router.get('/me', (req, res) => {
    if (req.session.user) {
        res.json(req.session.user);
    } else {
        res.status(401).json({ error: 'Not authenticated' });
    }
});

module.exports = router;
