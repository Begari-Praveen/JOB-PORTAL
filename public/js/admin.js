// Check authentication
async function checkAuth() {
    try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) {
            window.location.href = '/index.html';
            return null;
        }
        return await res.json();
    } catch (e) {
        window.location.href = '/index.html';
    }
}

let currentUser = null;

document.addEventListener('DOMContentLoaded', async () => {
    currentUser = await checkAuth();
    if (!currentUser || currentUser.role !== 'admin') {
        window.location.href = '/index.html';
        return;
    }

    loadStats();
    loadJobs();
    loadStudents();

    // Modal Logic (Post Job)
    const postJobModal = document.getElementById('post-job-modal');
    document.getElementById('btn-open-post-job').onclick = () => {
        postJobModal.classList.remove('d-none');
    };
    document.getElementById('btn-close-modal').onclick = () => {
        postJobModal.classList.add('d-none');
    };
    document.getElementById('btn-cancel-modal').onclick = () => {
        postJobModal.classList.add('d-none');
    };

    // Modal Logic (Student Details)
    const studentModal = document.getElementById('student-modal');
    document.getElementById('btn-close-student-modal').onclick = () => {
        studentModal.classList.add('d-none');
    }

    // Navigation
    const links = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('.content-section');

    links.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            links.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            sections.forEach(s => s.classList.add('d-none'));
            const targetId = link.getAttribute('data-target');
            document.getElementById(targetId).classList.remove('d-none');
        });
    });

    // Post Job Form
    document.getElementById('post-job-form').onsubmit = async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());

        try {
            const res = await fetch('/api/admin/jobs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            if (res.ok) {
                alert('Job Posted Successfully');
                e.target.reset();
                postJobModal.classList.add('d-none');
                loadStats();
                loadJobs();
            } else {
                alert('Error posting job');
            }
        } catch (err) { alert('Error connecting to server'); }
    };

    // Logout
    document.getElementById('btn-logout').onclick = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.href = '/index.html';
    };
});

async function loadStats() {
    try {
        const res = await fetch('/api/admin/stats');
        const data = await res.json();
        document.getElementById('stat-jobs').textContent = data.jobs;
        document.getElementById('stat-students').textContent = data.students;
        document.getElementById('stat-apps').textContent = data.applications;
    } catch (err) { }
}

async function loadJobs() {
    try {
        const res = await fetch('/api/admin/jobs');
        const jobs = await res.json();
        const tbody = document.getElementById('jobs-list-body');
        if (tbody) {
            tbody.innerHTML = '';
            if (jobs.length === 0) {
                tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">No jobs posted yet.</td></tr>';
                return;
            }
            jobs.forEach(job => {
                const tr = document.createElement('tr');
                const jobData = encodeURIComponent(JSON.stringify(job)).replace(/'/g, '%27');
                tr.innerHTML = `
                    <td>
                        <div style="font-weight: 500; cursor: pointer; color: var(--primary);" onclick="viewJob('${jobData}')">${job.job_title}</div>
                        <div style="font-size: 0.8em; color: var(--text-muted);">${job.job_type || 'Full Time'}</div>
                    </td>
                    <td>${job.company_name}</td>
                    <td>-</td> 
                    <td>
                        <span class="badge badge-success">Active</span>
                        <button class="btn btn-sm btn-danger ml-2" onclick="viewJob('${jobData}')" style="margin-left:10px; font-size: 0.75rem;">Manage</button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }
    } catch (err) { console.error('Error loading jobs:', err); }
}

function viewJob(encodedData) {
    const job = JSON.parse(decodeURIComponent(encodedData));
    const modal = document.getElementById('job-details-modal');
    const content = document.getElementById('job-details-content');

    // Setup Close Button for this modal
    document.getElementById('btn-close-job-modal').onclick = () => {
        modal.classList.add('d-none');
    };

    content.innerHTML = `
        <div style="margin-bottom: 20px;">
            <div style="display: flex; justify-content: space-between; align-items: start;">
                <div>
                     <h2 style="margin: 0; color: var(--primary);">${job.job_title}</h2>
                     <h4 style="margin: 5px 0; color: #64748b;">${job.company_name}</h4>
                </div>
                <div class="badge badge-gray" style="font-size: 0.9rem;">${job.job_type || 'Full Time'}</div>
            </div>
        </div>

        <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin-bottom: 20px; display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
            <div><strong>Eligibility:</strong> <br>${job.eligibility || 'N/A'}</div>
            <div><strong>Skills:</strong> <br>${job.required_skills || 'N/A'}</div>
            <div style="grid-column: span 2;"><strong>Apply Link:</strong> <a href="${job.apply_link}" target="_blank">${job.apply_link}</a></div>
        </div>

        <div style="margin-bottom: 30px;">
            <h4 style="border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">Job Description</h4>
            <p style="white-space: pre-line; line-height: 1.6; color: #334155;">${job.job_description}</p>
        </div>

        <div style="display: flex; justify-content: flex-end; gap: 10px; border-top: 1px solid #e2e8f0; padding-top: 20px;">
             <button class="btn btn-danger" onclick="deleteJob(${job.id})">🗑️ Delete Job</button>
        </div>
    `;

    modal.classList.remove('d-none');
}

async function deleteJob(id) {
    if (!confirm('Are you sure you want to delete this job? This action cannot be undone.')) return;

    try {
        const res = await fetch(`/api/admin/jobs/${id}`, { method: 'DELETE' });
        if (res.ok) {
            alert('Job deleted successfully');
            document.getElementById('job-details-modal').classList.add('d-none');
            loadJobs();
            loadStats();
        } else {
            alert('Failed to delete job');
        }
    } catch (err) {
        alert('Error connecting to server');
    }
}




async function loadStudents() {
    try {
        const res = await fetch('/api/admin/students');
        const students = await res.json();
        const tbody = document.getElementById('students-list-body');
        tbody.innerHTML = '';

        if (students.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No students found.</td></tr>';
            return;
        }

        students.forEach(s => {
            const tr = document.createElement('tr');
            const studentData = encodeURIComponent(JSON.stringify(s)).replace(/'/g, '%27');

            tr.innerHTML = `
                <td>
                    <div style="display: flex; align-items: center; gap: 12px; cursor: pointer;" onclick="viewStudent('${studentData}')">
                        <img src="${s.profile_photo || 'https://ui-avatars.com/api/?name=' + s.full_name}" 
                             style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; border: 2px solid transparent; transition: border-color 0.2s;"
                             onmouseover="this.style.border='2px solid var(--primary)'"
                             onmouseout="this.style.border='2px solid transparent'">
                        <div>
                            <div style="font-weight: 500; color: var(--primary);">${s.full_name || 'Unset Name'}</div>
                            <div style="font-size: 0.8em; color: var(--text-muted);">${s.email}</div>
                        </div>
                    </div>
                </td>
                <td>${s.college || '-'}</td>
                <td><span class="badge badge-gray">${s.cgpa || '-'}</span></td>
                <td><small>${s.skills || '-'}</small></td>
                <td>${s.jobs_applied}</td>
                <td>
                    <button class="btn btn-sm btn-secondary" onclick="viewStudent('${studentData}')">View Details</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (err) { console.error(err); }
}

function viewStudent(encodedData) {
    const s = JSON.parse(decodeURIComponent(encodedData));
    const modal = document.getElementById('student-modal');
    const content = document.getElementById('student-details-content');

    content.innerHTML = `
        <div style="display: flex; gap: 30px; align-items: start;">
            <img src="${s.profile_photo || 'https://ui-avatars.com/api/?name=' + s.full_name}" 
                 style="width: 120px; height: 120px; border-radius: 50%; object-fit: cover; border: 4px solid #f1f5f9;">
            <div style="flex: 1;">
                <h2 style="margin: 0 0 5px 0;">${s.full_name || 'No Name'}</h2>
                <div style="color: var(--text-muted); margin-bottom: 15px;">${s.email}</div>
                
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; background: #f8fafc; padding: 20px; border-radius: 12px;">
                    <div><strong>College:</strong> ${s.college || 'N/A'}</div>
                    <div><strong>CGPA:</strong> ${s.cgpa || 'N/A'}</div>
                    <div><strong>State:</strong> ${s.state || 'N/A'}</div>
                    <div><strong>Area:</strong> ${s.area || 'N/A'}</div>
                    <div style="grid-column: span 2;"><strong>Skills:</strong> ${s.skills || 'N/A'}</div>
                </div>
            </div>
        </div>
        
        <div style="margin-top: 30px;">
            <h4 style="border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">Educational Background</h4>
            <p style="color: #475569; line-height: 1.6;">${s.education || 'No details provided.'}</p>
        </div>

        <div style="margin-top: 20px;">
            <h4 style="border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">Experience</h4>
            <p style="color: #475569; line-height: 1.6;">${s.experience || 'No details provided.'}</p>
        </div>
        
        <div style="margin-top: 30px; display: flex; justify-content: flex-end;">
             ${s.resume ? `<a href="${s.resume}" target="_blank" class="btn btn-primary">Download Resume (PDF)</a>` : '<span class="text-muted">No Resume Uploaded</span>'}
        </div>
    `;

    modal.classList.remove('d-none');
}
