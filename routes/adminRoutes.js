const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Middleware
const isAdmin = (req, res, next) => {
    if (req.session.user && req.session.user.role === 'admin') {
        next();
    } else {
        res.status(403).json({ error: 'Access denied' });
    }
};

// Post Job
router.post('/jobs', isAdmin, async (req, res) => {
    const { job_title, company_name, required_skills, eligibility, job_description, apply_link } = req.body;
    try {
        await db.query('INSERT INTO jobs (job_title, company_name, required_skills, eligibility, job_description, apply_link) VALUES (?, ?, ?, ?, ?, ?)',
            [job_title, company_name, required_skills, eligibility, job_description, apply_link]);
        res.status(201).json({ message: 'Job posted successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Delete Job
router.delete('/jobs/:id', isAdmin, async (req, res) => {
    try {
        await db.query('DELETE FROM jobs WHERE id = ?', [req.params.id]);
        res.json({ message: 'Job deleted successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get Hosted Jobs (Admin)
router.get('/jobs', isAdmin, async (req, res) => {
    try {
        const [jobs] = await db.query('SELECT * FROM jobs ORDER BY id DESC');
        res.json(jobs);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});



// Get Dashboard Stats
router.get('/stats', isAdmin, async (req, res) => {
    try {
        const [jobCount] = await db.query('SELECT COUNT(*) as total FROM jobs');
        const [studentCount] = await db.query('SELECT COUNT(*) as total FROM students');
        const [appCount] = await db.query('SELECT COUNT(*) as total FROM applications');
        res.json({
            jobs: jobCount[0].total,
            students: studentCount[0].total,
            applications: appCount[0].total
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get All Students
router.get('/students', isAdmin, async (req, res) => {
    try {
        const [students] = await db.query(`
            SELECT s.*, u.email, 
            (SELECT COUNT(*) FROM applications WHERE student_id = s.id) as jobs_applied 
            FROM students s 
            JOIN users u ON s.user_id = u.id
        `);
        res.json(students);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
