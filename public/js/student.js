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
    if (!currentUser || currentUser.role !== 'student') {
        window.location.href = '/index.html';
        return;
    }

    // Set Sidebar Info
    const name = currentUser.full_name || 'Student';
    document.getElementById('side-name').textContent = name;
    document.getElementById('side-area').textContent = currentUser.area || 'General';

    // Profile Image Fallback
    const profilePic = currentUser.profile_photo || `https://ui-avatars.com/api/?name=${name}&background=random`;
    document.getElementById('side-profile-pic').src = profilePic;

    loadJobs();
    loadHistory();
    loadProfile();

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

            // Show search only on jobs section
            const searchInput = document.getElementById('search-jobs');
            if (targetId === 'jobs-section') {
                searchInput.classList.remove('d-none');
            } else {
                searchInput.classList.add('d-none');
            }
        });
    });

    // Profile Form
    document.getElementById('profile-form').onsubmit = async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);

        try {
            const res = await fetch('/api/student/profile', {
                method: 'POST', // Using POST for file uploads via multer
                body: formData
            });
            if (res.ok) {
                alert('Profile updated successfully!');
                location.reload();
            } else {
                alert('Error updating profile');
            }
        } catch (err) { alert('Error'); }
    }

    // Logout
    document.getElementById('btn-logout').onclick = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.href = '/index.html';
    };
});

async function loadJobs() {
    try {
        const res = await fetch('/api/student/jobs');
        const jobs = await res.json();
        const container = document.getElementById('jobs-list');
        container.innerHTML = '';

        if (jobs.length === 0) {
            container.innerHTML = '<p class="text-muted">No active job openings at the moment.</p>';
            return;
        }

        jobs.forEach(job => {
            const card = document.createElement('div');
            card.className = 'card';
            const jobData = encodeURIComponent(JSON.stringify(job)).replace(/'/g, '%27');

            card.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                    <div>
                        <span class="badge badge-gray" style="margin-bottom: 8px; display: inline-block;">${job.job_type || 'Full Time'}</span>
                        <h3 style="margin: 0; color: var(--primary); cursor: pointer;" onclick="viewJob('${jobData}')">${job.job_title}</h3>
                        <div style="font-weight: 600; font-size: 0.95rem; margin-top: 5px;">${job.company_name}</div>
                    </div>
                </div>
                
                <div style="margin: 15px 0; color: #475569; font-size: 0.9rem; line-height: 1.5;">
                    <div><strong>Skills:</strong> ${job.required_skills}</div>
                    <div style="margin-top: 5px;"><strong>Eligibility:</strong> ${job.eligibility}</div>
                </div>

                <div style="display: flex; gap: 10px; margin-top: 20px;">
                    <button class="btn btn-primary" style="flex: 1;" onclick="viewJob('${jobData}')">View Details</button>
                    <button class="btn btn-secondary" onclick="markApplied(${job.id})">I Applied</button>
                </div>
            `;
            container.appendChild(card);
        });

    } catch (err) { console.error(err); }
}

function viewJob(encodedData) {
    const job = JSON.parse(decodeURIComponent(encodedData));
    const modal = document.getElementById('job-details-modal');
    const content = document.getElementById('job-details-content');

    // Setup Close Button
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
        </div>

        <div style="margin-bottom: 30px;">
            <h4 style="border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">Job Description</h4>
            <p style="white-space: pre-line; line-height: 1.6; color: #334155;">${job.job_description}</p>
        </div>

        <div style="display: flex; justify-content: flex-end; gap: 10px; border-top: 1px solid #e2e8f0; padding-top: 20px;">
             <a href="${job.apply_link}" target="_blank" class="btn btn-primary" style="padding: 12px 30px;">Apply on Official Website ↗</a>
        </div>
    `;

    modal.classList.remove('d-none');
}



async function loadHistory() {
    try {
        const res = await fetch('/api/student/history');
        const apps = await res.json();
        const tbody = document.getElementById('history-list-body');
        tbody.innerHTML = '';

        if (apps.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">You haven\'t applied to any jobs yet.</td></tr>';
            return;
        }

        apps.forEach(app => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${app.job_title}</td>
                <td>${app.company_name}</td>
                <td>${new Date(app.applied_at).toLocaleDateString()}</td>
                <td><span class="badge badge-success">Applied</span></td>
            `;
            tbody.appendChild(tr);
        });
    } catch (err) { }
}

async function markApplied(jobId) {
    if (!confirm('Mark as applied? This adds it to your history.')) return;
    try {
        const res = await fetch('/api/student/apply', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ job_id: jobId })
        });
        if (res.ok) {
            alert('Marked as applied!');
            loadHistory();
        } else {
            const d = await res.json();
            alert(d.error);
        }
    } catch (err) { alert('Error'); }
}

async function loadProfile() {
    try {
        const res = await fetch('/api/student/profile');
        const user = await res.json();

        // Update Sidebar with real data
        const name = user.full_name || 'Student';
        document.getElementById('side-name').textContent = name;
        document.getElementById('side-area').textContent = user.area || 'General';
        const profilePic = user.profile_photo || `https://ui-avatars.com/api/?name=${name}&background=random`;
        document.getElementById('side-profile-pic').src = profilePic;

        // Populate inputs
        const form = document.getElementById('profile-form');
        ['full_name', 'email', 'college', 'cgpa', 'state', 'skills', 'education'].forEach(field => {
            if (form[field]) form[field].value = user[field] || '';
        });
        // Date handling
        if (user.dob) {
            form.dob.value = new Date(user.dob).toISOString().split('T')[0];
        }

    } catch (err) { }
}
