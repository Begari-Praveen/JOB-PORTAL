const express = require('express');
const router = express.Router();
const db = require('../config/db');
const multer = require('multer');
const path = require('path');

// Multer Setup
const storage = multer.diskStorage({
    destination: './public/uploads/',
    filename: (req, file, cb) => {
        cb(null, 'file_' + Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// Middleware to check if student
const isStudent = (req, res, next) => {
    if (req.session.user && req.session.user.role === 'student') {
        next();
    } else {
        res.status(403).json({ error: 'Access denied' });
    }
};

// Get Profile
router.get('/profile', isStudent, async (req, res) => {
    try {
        const [student] = await db.query('SELECT * FROM students WHERE user_id = ?', [req.session.user.id]);
        if (student.length > 0) {
            // Get email from session user
            student[0].email = req.session.user.email;
            res.json(student[0]);
        } else {
            res.status(404).json({ error: 'Profile not found' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Update Profile
router.post('/profile', isStudent, upload.fields([{ name: 'profile_photo' }, { name: 'resume' }]), async (req, res) => {
    try {
        const { full_name, dob, college, cgpa, area, state, skills, education, experience, interests } = req.body;
        const profile_photo = req.files['profile_photo'] ? '/uploads/' + req.files['profile_photo'][0].filename : undefined;
        const resume = req.files['resume'] ? '/uploads/' + req.files['resume'][0].filename : undefined;

        let query = `UPDATE students SET full_name=?, dob=?, college=?, cgpa=?, area=?, state=?, skills=?, education=?, experience=?, interests=?`;
        let params = [full_name, dob, college, cgpa, area, state, skills, education, experience, interests];

        if (profile_photo) {
            query += `, profile_photo=?`;
            params.push(profile_photo);
        }
        if (resume) {
            query += `, resume=?`;
            params.push(resume);
        }

        query += ` WHERE user_id=?`;
        params.push(req.session.user.id);

        await db.query(query, params);
        res.json({ message: 'Profile updated' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});


// Get Available Jobs
router.get('/jobs', isStudent, async (req, res) => {
    try {
        const [jobs] = await db.query('SELECT * FROM jobs ORDER BY id DESC');
        res.json(jobs);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});



// Apply for Job (Record "I Applied")
router.post('/apply', isStudent, async (req, res) => {
    const { job_id } = req.body;
    try {
        // Get student ID first
        const [student] = await db.query('SELECT id FROM students WHERE user_id = ?', [req.session.user.id]);
        if (student.length === 0) return res.status(400).json({ error: 'Student profile not ready' });

        const studentId = student[0].id;

        // Check already applied
        const [existing] = await db.query('SELECT * FROM applications WHERE student_id = ? AND job_id = ?', [studentId, job_id]);
        if (existing.length > 0) {
            return res.status(400).json({ error: 'Already applied' });
        }

        await db.query('INSERT INTO applications (student_id, job_id) VALUES (?, ?)', [studentId, job_id]);
        res.json({ message: 'Application recorded' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get Application History
router.get('/history', isStudent, async (req, res) => {
    try {
        const [student] = await db.query('SELECT id FROM students WHERE user_id = ?', [req.session.user.id]);
        if (student.length === 0) return res.json([]);
        const studentId = student[0].id;

        const [apps] = await db.query(`
            SELECT a.*, j.job_title, j.company_name 
            FROM applications a 
            JOIN jobs j ON a.job_id = j.id 
            WHERE a.student_id = ?
            ORDER BY a.applied_at DESC
        `, [studentId]);
        res.json(apps);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
