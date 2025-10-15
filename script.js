// --- MOCK DATA & STORAGE ---
let studentData = [
    {
        id: "S001", name: "Anya Sharma", grade: "10th", parentContact: "9876543210", email: "anya.s@school.edu", status: "Active", feesDue: 5000,
        attendance: { present: 95, absent: 5 },
        grades: { Math: 92, Science: 88, English: 95, History: 85 },
        profilePic: "https://via.placeholder.com/150/0056b3/FFFFFF?text=AS" // Mock image
    },
    {
        id: "S002", name: "Ravi Patel", grade: "10th", parentContact: "8765432109", email: "ravi.p@school.edu", status: "Active", feesDue: 0,
        attendance: { present: 90, absent: 10 },
        grades: { Math: 75, Science: 82, English: 70, History: 90 },
        profilePic: "https://via.placeholder.com/150/28a745/FFFFFF?text=RP"
    },
    {
        id: "S003", name: "Leah Chen", grade: "11th", parentContact: "7654321098", email: "leah.c@school.edu", status: "Inactive", feesDue: 12000,
        attendance: { present: 85, absent: 15 },
        grades: { Math: 98, Science: 95, English: 99, History: 92 },
        profilePic: "https://via.placeholder.com/150/dc3545/FFFFFF?text=LC"
    }
];

const mockUsers = {
    'admin': { pass: '1234', role: 'admin' },
    'teacher': { pass: '1234', role: 'teacher' },
    'S001': { pass: '1234', role: 'student' }
};

let currentRole = null;
let currentUserId = null;

// --- UTILITY FUNCTIONS ---
function loadData() {
    const data = localStorage.getItem('ascend_lite_sms_data');
    if (data) {
        studentData = JSON.parse(data);
    }
}

function saveData() {
    localStorage.setItem('ascend_lite_sms_data', JSON.stringify(studentData));
}

function calculateGPA(grades) {
    if (Object.keys(grades).length === 0) return 0;
    const sum = Object.values(grades).reduce((a, b) => a + b, 0);
    return (sum / Object.keys(grades).length).toFixed(2);
}

// --- RENDERING FUNCTIONS ---

function renderNavigation() {
    const nav = $('#main-nav');
    nav.empty();

    const adminLinks = `
        <a href="#" data-module="dashboard"><i class="fas fa-tachometer-alt"></i> Dashboard</a>
        <a href="#" data-module="students"><i class="fas fa-users"></i> Student Records</a>
        <a href="#" data-module="fees"><i class="fas fa-dollar-sign"></i> Fee Management</a>
    `;
    const teacherLinks = `
        <a href="#" data-module="dashboard"><i class="fas fa-tachometer-alt"></i> My Dashboard</a>
        <a href="#" data-module="students"><i class="fas fa-users"></i> Class Records</a>
    `;
    const studentLinks = `
        <a href="#" data-module="profile"><i class="fas fa-user-circle"></i> My Profile</a>
        <a href="#" data-module="timetable"><i class="fas fa-calendar-alt"></i> Timetable</a>
    `;
    const logoutLink = `<a href="#" id="logout-btn" class="mt-4"><i class="fas fa-sign-out-alt"></i> Logout</a>`;

    if (currentRole === 'admin') nav.html(adminLinks);
    else if (currentRole === 'teacher') nav.html(teacherLinks);
    else if (currentRole === 'student') nav.html(studentLinks);

    nav.append(logoutLink);
}

function renderDashboard() {
    const totalStudents = studentData.length;
    const feesDueSum = studentData.reduce((sum, s) => sum + s.feesDue, 0).toLocaleString('en-IN');
    const avgAttendance = (studentData.reduce((sum, s) => sum + s.attendance.present, 0) / totalStudents).toFixed(1);

    const content = `
        <h2>Dashboard Overview ${currentRole === 'student' ? '' : `(${currentRole.toUpperCase()})`}</h2>
        <div class="dashboard-grid">
            <div class="card">
                <h3>Total Students</h3>
                <p class="value">${totalStudents}</p>
            </div>
            <div class="card">
                <h3>Avg. Attendance (%)</h3>
                <p class="value">${avgAttendance}</p>
            </div>
            ${currentRole === 'admin' ? `
                <div class="card">
                    <h3>Total Fees Due (₹)</h3>
                    <p class="value">₹${feesDueSum}</p>
                </div>
            ` : ''}
            <div class="card">
                <h3>Academic Performance</h3>
                <canvas id="grade-chart" width="400" height="400"></canvas>
            </div>
        </div>
    `;
    $('#main-content').html(content);
    drawGradeChart();
}

function drawGradeChart() {
    const grades = studentData.flatMap(s => Object.values(s.grades));
    const gradeCounts = { 'A (90-100)': 0, 'B (80-89)': 0, 'C (70-79)': 0, 'D (<70)': 0 };

    grades.forEach(g => {
        if (g >= 90) gradeCounts['A (90-100)']++;
        else if (g >= 80) gradeCounts['B (80-89)']++;
        else if (g >= 70) gradeCounts['C (70-79)']++;
        else gradeCounts['D (<70)']++;
    });

    const ctx = document.getElementById('grade-chart').getContext('2d');
    new Chart(ctx, {
        type: 'pie',
        data: {
            labels: Object.keys(gradeCounts),
            datasets: [{
                data: Object.values(gradeCounts),
                backgroundColor: ['#28a745', '#007bff', '#ffc107', '#dc3545'],
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: 'top' },
                title: { display: true, text: 'Overall Grade Distribution' }
            }
        }
    });
}

function renderStudentList() {
    let content = `
        <h2>Student Records</h2>
        ${currentRole === 'admin' ? '<button class="btn-primary" id="add-student-btn"><i class="fas fa-plus"></i> Add New Student</button>' : ''}
        <input type="text" id="search-bar" placeholder="Search by Name or ID...">
        <table>
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Grade</th>
                    <th>Fees Due (₹)</th>
                    <th>Status</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody id="student-table-body">
                </tbody>
        </table>
    `;
    $('#main-content').html(content);
    updateStudentTable();
}

function updateStudentTable(filter = '') {
    const tbody = $('#student-table-body');
    tbody.empty();
    const students = studentData.filter(s =>
        s.name.toLowerCase().includes(filter.toLowerCase()) ||
        s.id.toLowerCase().includes(filter.toLowerCase())
    );

    students.forEach(student => {
        const row = `
            <tr>
                <td>${student.id}</td>
                <td><a href="#" class="view-profile-link" data-id="${student.id}">${student.name}</a></td>
                <td>${student.grade}</td>
                <td>${student.feesDue.toLocaleString('en-IN')}</td>
                <td>${student.status}</td>
                <td>
                    <button class="action-btn btn-view view-profile-btn" data-id="${student.id}"><i class="fas fa-eye"></i> View</button>
                    ${currentRole === 'admin' ? `
                        <button class="action-btn btn-edit edit-student-btn" data-id="${student.id}"><i class="fas fa-edit"></i> Edit</button>
                        <button class="action-btn btn-delete delete-student-btn" data-id="${student.id}"><i class="fas fa-trash"></i> Delete</button>
                    ` : ''}
                </td>
            </tr>
        `;
        tbody.append(row);
    });
}

function renderStudentProfile(studentId) {
    const student = studentData.find(s => s.id === studentId);
    if (!student) {
        $('#main-content').html('<h2>Student Not Found</h2><p>The requested student record does not exist.</p>');
        return;
    }

    const studentGPA = calculateGPA(student.grades);
    const feesStatus = student.feesDue > 0 ? `<span style="color:red; font-weight:bold;">₹${student.feesDue.toLocaleString('en-IN')} DUE</span>` : `<span style="color:green; font-weight:bold;">CLEARED</span>`;

    const content = `
        <h2>Student Profile: ${student.name} (${student.id})</h2>
        <div id="student-profile-view">
            <div id="student-info-card" class="card">
                <img src="${student.profilePic}" alt="${student.name}'s photo">
                <h3>${student.name}</h3>
                <p>Grade: **${student.grade}**</p>
                <p>Status: **${student.status}**</p>
                <p>Fees: ${feesStatus}</p>
            </div>

            <div id="profile-details">
                <div class="profile-tab-nav">
                    <button class="tab-btn active" data-tab="academic">Academic & Grades</button>
                    <button class="tab-btn" data-tab="attendance">Attendance</button>
                    <button class="tab-btn" data-tab="contact">Contact Info</button>
                </div>
                <div id="profile-tab-content-container" class="profile-tab-content">
                    </div>
            </div>
        </div>
    `;
    $('#main-content').html(content);
    
    // Render default tab content (Academic)
    renderAcademicTab(student);
}

function renderAcademicTab(student) {
    const gradesHtml = `
        <h3>Grades Overview (GPA: ${calculateGPA(student.grades)})</h3>
        <table>
            <thead>
                <tr><th>Subject</th><th>Score</th>${currentRole === 'teacher' ? '<th>Action</th>' : ''}</tr>
            </thead>
            <tbody>
                ${Object.entries(student.grades).map(([subject, score]) => `
                    <tr>
                        <td>${subject}</td>
                        <td>${score}%</td>
                        ${currentRole === 'teacher' ? `<td><button class="teacher-grade-update" data-id="${student.id}" data-subject="${subject}">Update</button></td>` : ''}
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
    $('#profile-tab-content-container').html(gradesHtml);
}

function renderAttendanceTab(student) {
    const totalDays = student.attendance.present + student.attendance.absent;
    const attendancePercentage = (student.attendance.present / totalDays * 100).toFixed(1);

    const attendanceHtml = `
        <h3>Attendance Summary</h3>
        <p>Total Days: **${totalDays}**</p>
        <p>Days Present: **${student.attendance.present}**</p>
        <p>Days Absent: **${student.attendance.absent}**</p>
        <p style="font-size: 1.5em; margin-top: 15px;">**Overall Percentage: ${attendancePercentage}%**</p>
        
        <p style="margin-top: 20px;">*Mock Attendance Heatmap Preview:*</p>
        <div style="display: flex; gap: 5px; margin-top: 10px;">
            ${Array.from({length: 20}).map((_, i) => `<div style="width: 20px; height: 20px; background-color: ${Math.random() > 0.8 ? '#dc3545' : '#28a745'}; border-radius: 2px;" title="Day ${i+1}"></div>`).join('')}
        </div>
    `;
    $('#profile-tab-content-container').html(attendanceHtml);
}

function renderContactTab(student) {
    const contactHtml = `
        <h3>Contact and Emergency Information</h3>
        <p>Email: **${student.email}**</p>
        <p>Parent Contact: **${student.parentContact}**</p>
        <p style="margin-top: 20px; color: #666;">*All communication is logged via the system.*</p>
    `;
    $('#profile-tab-content-container').html(contactHtml);
}

function renderTimetable() {
    const timetableData = [
        { time: "9:00 AM", mon: "Math", tue: "Science", wed: "History", thu: "English", fri: "Elective" },
        { time: "10:00 AM", mon: "Science", tue: "Math", wed: "English", thu: "History", fri: "Math" },
        { time: "11:00 AM", mon: "Break", tue: "Break", wed: "Break", thu: "Break", fri: "Break" },
        { time: "11:30 AM", mon: "English", tue: "History", wed: "Math", thu: "Science", fri: "History" }
    ];

    let tableHtml = `
        <h2>My Weekly Timetable</h2>
        <table>
            <thead>
                <tr>
                    <th>Time</th><th>Monday</th><th>Tuesday</th><th>Wednesday</th><th>Thursday</th><th>Friday</th>
                </tr>
            </thead>
            <tbody>
                ${timetableData.map(row => `
                    <tr>
                        <td>**${row.time}**</td>
                        <td>${row.mon}</td>
                        <td>${row.tue}</td>
                        <td>${row.wed}</td>
                        <td>${row.thu}</td>
                        <td>${row.fri}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
        <p style="margin-top: 20px; color:red;">**Note:** Always check for real-time room change alerts on the app. (Mock Alert)</p>
    `;
    $('#main-content').html(tableHtml);
}

// --- EVENT HANDLERS & INITIALIZATION (jQuery) ---

$(document).ready(function() {
    loadData();

    // 1. LOGIN LOGIC
    $('#login-form').on('submit', function(e) {
        e.preventDefault();
        const user = $('#username').val();
        const pass = $('#password').val();

        if (mockUsers[user] && mockUsers[user].pass === pass) {
            currentRole = mockUsers[user].role;
            currentUserId = user;
            $('#login-screen').addClass('hidden');
            $('#app-container').removeClass('hidden');
            renderNavigation();
            // Default view after login
            if (currentRole === 'student') {
                renderStudentProfile(currentUserId);
            } else {
                renderDashboard();
            }
        } else {
            $('#login-error').text('Invalid username or password.').fadeIn().delay(3000).fadeOut();
        }
    });

    // 2. NAVIGATION & MODULE SWITCHING
    $(document).on('click', '#main-nav a', function(e) {
        e.preventDefault();
        const module = $(this).data('module');

        $('#main-nav a').removeClass('active');
        $(this).addClass('active');

        switch(module) {
            case 'dashboard': renderDashboard(); break;
            case 'students': renderStudentList(); break;
            case 'profile': renderStudentProfile(currentUserId); break;
            case 'timetable': renderTimetable(); break;
            case 'fees': $('#main-content').html('<h2>Fee Management</h2><p>Advanced Fee tracking and payment gateway simulation goes here...</p>'); break;
        }
    });

    // 3. STUDENT PROFILE TAB SWITCHING
    $(document).on('click', '.tab-btn', function() {
        $('.tab-btn').removeClass('active');
        $(this).addClass('active');
        const tab = $(this).data('tab');
        const studentId = $('.view-profile-btn.active, .view-profile-link.active').data('id') || currentUserId;
        const student = studentData.find(s => s.id === studentId);

        if (!student) return;

        switch(tab) {
            case 'academic': renderAcademicTab(student); break;
            case 'attendance': renderAttendanceTab(student); break;
            case 'contact': renderContactTab(student); break;
        }
    });

    // 4. STUDENT LIST ACTIONS (Admin/Teacher)
    $(document).on('click', '.view-profile-btn, .view-profile-link', function(e) {
        e.preventDefault();
        const studentId = $(this).data('id');
        // Visually mark the active row/link if necessary
        $('.view-profile-btn').removeClass('active'); 
        $(this).addClass('active');
        renderStudentProfile(studentId);
    });

    // 5. SEARCH/FILTER
    $(document).on('keyup', '#search-bar', function() {
        const filter = $(this).val();
        updateStudentTable(filter);
    });

    // 6. CRUD - ADD/EDIT (Modal Logic)
    $(document).on('click', '#add-student-btn', function() {
        $('#student-form')[0].reset();
        $('#student-modal h3').text('Add New Student Record');
        $('#student-id').val(''); // Clear ID for new record
        $('#student-modal').removeClass('hidden');
    });

    $(document).on('click', '.edit-student-btn', function() {
        const studentId = $(this).data('id');
        const student = studentData.find(s => s.id === studentId);

        $('#student-modal h3').text('Edit Student Record');
        $('#student-id').val(studentId); // Hidden field to track the record being edited
        $('#form-id').val(student.id).prop('disabled', true); // ID cannot be changed
        $('#form-name').val(student.name);
        $('#form-grade').val(student.grade);
        $('#form-email').val(student.email);
        $('#form-fees').val(student.feesDue);
        
        $('#student-modal').removeClass('hidden');
    });

    $('#student-form').on('submit', function(e) {
        e.preventDefault();
        const studentId = $('#student-id').val();
        const id = $('#form-id').val();
        const name = $('#form-name').val();
        const grade = $('#form-grade').val();
        const email = $('#form-email').val();
        const feesDue = parseInt($('#form-fees').val());

        if (studentId) {
            // EDIT/UPDATE existing record
            const index = studentData.findIndex(s => s.id === studentId);
            if (index !== -1) {
                studentData[index] = {
                    ...studentData[index],
                    name, grade, email, feesDue
                };
            }
        } else {
            // CREATE new record
            studentData.push({
                id, name, grade, email, feesDue, status: "Active",
                parentContact: 'N/A', // default values
                attendance: { present: 0, absent: 0 },
                grades: { Math: 0, Science: 0, English: 0 },
                profilePic: "https://via.placeholder.com/150/000000/FFFFFF?text=NEW"
            });
        }
        
        saveData();
        updateStudentTable();
        $('#student-modal').addClass('hidden');
    });

    // 7. CRUD - DELETE
    $(document).on('click', '.delete-student-btn', function() {
        const studentId = $(this).data('id');
        if (confirm(`Are you sure you want to delete student ${studentId}? This action cannot be undone.`)) {
            studentData = studentData.filter(s => s.id !== studentId);
            saveData();
            updateStudentTable();
            $('#main-content').html('<h2>Student Record Deleted</h2><p>The record was successfully removed.</p>');
        }
    });

    // 8. Teacher Grade Update Modal
    $(document).on('click', '.teacher-grade-update', function() {
        const studentId = $(this).data('id');
        const subject = $(this).data('subject');
        const student = studentData.find(s => s.id === studentId);

        if (!student) return;

        $('#grade-modal-student-id').val(studentId);
        $('#grade-modal-student-name').text(student.name);

        const select = $('#subject-select');
        select.empty();
        Object.keys(student.grades).forEach(subj => {
            const selected = subj === subject ? 'selected' : '';
            select.append(`<option value="${subj}" ${selected}>${subj}</option>`);
        });
        $('#new-grade').val(student.grades[subject]);
        $('#grade-modal').removeClass('hidden');
    });

    $('#grade-form').on('submit', function(e) {
        e.preventDefault();
        const studentId = $('#grade-modal-student-id').val();
        const subject = $('#subject-select').val();
        const newGrade = parseInt($('#new-grade').val());

        const student = studentData.find(s => s.id === studentId);
        if (student) {
            student.grades[subject] = newGrade;
            saveData();
            // Re-render the profile view to show updated grade and GPA
            renderStudentProfile(studentId);
            // Switch back to the academic tab
            $('.tab-btn[data-tab="academic"]').click();
            alert(`Grade for ${student.name} in ${subject} updated to ${newGrade}!`);
        }
        $('#grade-modal').addClass('hidden');
    });


    // 9. MODAL CLOSING
    $(document).on('click', '.close-btn', function() {
        $(this).closest('.modal').addClass('hidden');
    });

    $(document).on('click', '#logout-btn', function(e) {
        e.preventDefault();
        currentRole = null;
        currentUserId = null;
        $('#app-container').addClass('hidden');
        $('#login-screen').removeClass('hidden');
        $('#login-form')[0].reset();
    });

    // Initial check (if data is available from previous session)
    if (currentRole) {
        $('#login-screen').addClass('hidden');
        $('#app-container').removeClass('hidden');
        renderNavigation();
        if (currentRole === 'student') {
            renderStudentProfile(currentUserId);
        } else {
            renderDashboard();
        }
    }
});