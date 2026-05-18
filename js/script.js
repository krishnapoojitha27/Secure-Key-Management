console.log('SecureKeyManager script loaded');
document.addEventListener('DOMContentLoaded', () => {
    let currentRole = 'admin'; // 'admin', 'auditor', 'developer'

    // --- Login / Logout Logic ---
    const loginOverlay = document.getElementById('login-overlay');
    const userRoleText = document.getElementById('current-user-role');
    const logoutBtn = document.querySelector('.logout-btn');
    const loginForm = document.getElementById('login-form');
    
    const navAccessControl = document.querySelector('[data-target="access-control"]');
    const navAuditLogs = document.querySelector('[data-target="audit-logs"]');
    const navAdminPanel = document.querySelector('[data-target="admin-panel"]');
    const btnGenerateKey = document.getElementById('btn-generate-key');

    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const user = document.getElementById('login-username').value.toLowerCase().trim();
            const pass = document.getElementById('login-password').value;
            
            let role = '';
            if (user === 'admin' && pass === 'admin123') role = 'admin';
            else if (user === 'auditor' && pass === 'auditor123') role = 'auditor';
            else if (user === 'developer' && pass === 'dev123') role = 'developer';
            else {
                alert('Access Denied: Invalid Username or Password!\n\nPlease check your credentials and try again.');
                return;
            }
            
            loginAs(role);
            loginForm.reset();
        });
    }

    function loginAs(role) {
        currentRole = role;
        if(loginOverlay) loginOverlay.style.display = 'none';
        
        // Reset visibility
        navAccessControl.style.display = 'flex';
        navAuditLogs.style.display = 'flex';
        navAdminPanel.style.display = 'flex';
        if(btnGenerateKey) btnGenerateKey.style.display = 'inline-flex';
        
        // Go back to dashboard on login
        document.querySelector('[data-target="dashboard"]').click();

        if (currentRole === 'auditor') {
            if(userRoleText) userRoleText.textContent = 'Security Auditor';
            navAccessControl.style.display = 'none';
            navAdminPanel.style.display = 'none';
            if(btnGenerateKey) btnGenerateKey.style.display = 'none';
        } else if (currentRole === 'developer') {
            if(userRoleText) userRoleText.textContent = 'Developer';
            navAccessControl.style.display = 'none';
            navAuditLogs.style.display = 'none';
            navAdminPanel.style.display = 'none';
        } else {
            if(userRoleText) userRoleText.textContent = 'Super Admin';
        }

        // re-render table to disable/enable buttons based on role
        loadKeys();
    };

    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            if(loginOverlay) loginOverlay.style.display = 'flex';
            currentRole = '';
        });
    }

    // --- Notification Logic ---
    const notifBtn = document.getElementById('notification-btn');
    const notifDropdown = document.getElementById('notification-dropdown');
    
    if (notifBtn && notifDropdown) {
        notifBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (notifDropdown.style.display === 'none') {
                notifDropdown.style.display = 'block';
            } else {
                notifDropdown.style.display = 'none';
            }
        });
        
        // Hide dropdown when clicking outside
        window.addEventListener('click', (e) => {
            if (!notifDropdown.contains(e.target)) {
                notifDropdown.style.display = 'none';
            }
        });
    }

    // --- Navigation Logic ---
    const navItems = document.querySelectorAll('.nav-links li');
    const sections = document.querySelectorAll('.page-section');
    const pageTitle = document.getElementById('page-title');
    const pageSubtitle = document.getElementById('page-subtitle');

    const pageInfo = {
        'dashboard': { title: 'Dashboard', sub: 'System Overview and Active Sessions' },
        'key-management': { title: 'Key Management', sub: 'Generate, Rotate, and Revoke Cryptographic Keys' },
        'access-control': { title: 'Access Control', sub: 'Manage RBAC and Fine-Grained ABAC Policies' },
        'audit-logs': { title: 'Audit Logs', sub: 'Immutable Security Events and Anomaly Detection' },
        'admin-panel': { title: 'Admin Panel', sub: 'System Configurations and Security Hardening' }
    };

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            if (item.classList.contains('logout-btn') || item.closest('.sidebar-footer')) return;

            // Remove active from all nav items
            navItems.forEach(nav => nav.classList.remove('active'));
            // Add active to clicked nav item
            item.classList.add('active');

            const targetId = item.getAttribute('data-target');

            // Hide all sections
            sections.forEach(sec => sec.classList.remove('active-section'));
            
            // Show target section
            if (targetId && document.getElementById(targetId)) {
                document.getElementById(targetId).classList.add('active-section');
            }

            // Update Header
            if (targetId && pageInfo[targetId]) {
                pageTitle.textContent = pageInfo[targetId].title;
                pageSubtitle.textContent = pageInfo[targetId].sub;
            }

            // Trigger specific section loads
            if (targetId === 'dashboard') loadDashboardStats();
            if (targetId === 'key-management') loadKeys();
            if (targetId === 'access-control') loadAccessControl();
        });
    });

    // --- Access Control Logic ---
    const rolesList = document.getElementById('roles-list');
    const policiesList = document.getElementById('policies-list');
    const addRoleBtn = document.getElementById('btn-add-role');
    const createPolicyBtn = document.getElementById('btn-create-policy');
    const addRoleModal = document.getElementById('add-role-modal');
    const policyModal = document.getElementById('policy-modal');
    const modal = document.getElementById('generate-key-modal');
    const addRoleForm = document.getElementById('add-role-form');
    const policyForm = document.getElementById('policy-form');
    const policyModalTitle = document.getElementById('policy-modal-title');
    const policyIdField = document.getElementById('policy-id');
    const policyExpressionField = document.getElementById('policy-expression');

    const roleNameField = document.getElementById('role-name');
    const roleDescriptionField = document.getElementById('role-description');

    const closeButtons = document.querySelectorAll('.close-modal');
    closeButtons.forEach(button => {
        button.addEventListener('click', () => {
            const parentModal = button.closest('.modal');
            if (parentModal) parentModal.classList.remove('active');
        });
    });

    const allModals = document.querySelectorAll('.modal');
    allModals.forEach(modalElement => {
        modalElement.addEventListener('click', (e) => {
            if (e.target === modalElement) {
                modalElement.classList.remove('active');
            }
        });
    });

    if (btnGenerateKey) {
        btnGenerateKey.addEventListener('click', () => {
            modal.classList.add('active');
        });
    }

    if (addRoleBtn) {
        addRoleBtn.addEventListener('click', () => {
            openAddRoleModal();
        });
    }

    if (createPolicyBtn) {
        createPolicyBtn.addEventListener('click', () => {
            openPolicyModal();
        });
    }

    let roles = [
        { id: 'super-admin', name: 'Super Admin', description: 'Full access to KMS and policies.' },
        { id: 'security-auditor', name: 'Security Auditor', description: 'Read-only access to Audit Logs and configs.' },
        { id: 'developer', name: 'Developer', description: 'Can generate keys in Dev environment only.' }
    ];

    let policies = [
        { id: 'policy-1', expression: 'Allow access IF Time = 09:00-17:00 AND IP in [10.0.0.0/8]' },
        { id: 'policy-2', expression: 'Deny access IF MFA_Status = False' }
    ];

    function renderRoles() {
        if (!rolesList) return;
        rolesList.innerHTML = roles.map(role => `
            <li>
                <strong>${role.name}</strong>
                <span>${role.description}</span>
            </li>
        `).join('');
    }

    function renderPolicies() {
        if (!policiesList) return;
        policiesList.innerHTML = policies.map(policy => `
            <div class="policy-item">
                <code>${policy.expression}</code>
                <div>
                    <button class="btn-small btn-secondary" onclick="window.editPolicy('${policy.id}')"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-small btn-danger" onclick="window.deletePolicy('${policy.id}')" style="margin-left: 8px;"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
        `).join('');
    }

    function loadAccessControl() {
        renderRoles();
        renderPolicies();
    }

    function openAddRoleModal() {
        if (!addRoleModal || !roleNameField || !roleDescriptionField) return;
        roleNameField.value = '';
        roleDescriptionField.value = '';
        addRoleModal.classList.add('active');
    }

    function openPolicyModal(editId) {
        if (!policyModal || !policyModalTitle || !policyIdField || !policyExpressionField) return;
        if (editId) {
            const existing = policies.find(policy => policy.id === editId);
            if (existing) {
                policyModalTitle.textContent = 'Edit Policy';
                policyIdField.value = existing.id;
                policyExpressionField.value = existing.expression;
            }
        } else {
            policyModalTitle.textContent = 'Create Policy';
            policyIdField.value = '';
            policyExpressionField.value = '';
        }
        policyModal.classList.add('active');
    }

    if (addRoleForm) {
        addRoleForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (!roleNameField || !roleDescriptionField || !addRoleModal) return;

            const name = roleNameField.value.trim();
            const description = roleDescriptionField.value.trim();

            if (!name || !description) {
                return alert('Please enter both role name and description.');
            }

            roles.push({
                id: `role-${Date.now()}`,
                name,
                description
            });

            renderRoles();
            addRoleModal.classList.remove('active');
            addRoleForm.reset();
        });
    }

    if (policyForm) {
        policyForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (!policyModal || !policyExpressionField || !policyIdField) return;

            const expression = policyExpressionField.value.trim();
            const existingId = policyIdField.value;

            if (!expression) {
                return alert('Please enter a policy expression.');
            }

            if (existingId) {
                const policy = policies.find(p => p.id === existingId);
                if (policy) {
                    policy.expression = expression;
                }
            } else {
                policies.push({
                    id: `policy-${Date.now()}`,
                    expression
                });
            }

            renderPolicies();
            policyModal.classList.remove('active');
            policyForm.reset();
        });
    }

    window.editPolicy = function(policyId) {
        openPolicyModal(policyId);
    };

    window.deletePolicy = function(policyId) {
        if (!confirm('Delete this policy?')) return;
        policies = policies.filter(policy => policy.id !== policyId);
        renderPolicies();
    };

    // --- API Integrations ---
    
    async function loadDashboardStats() {
        try {
            const res = await fetch('/api/dashboard/stats');
            const data = await res.json();
            
            const statsGrid = document.querySelector('.stats-grid');
            if (statsGrid) {
                const numbers = statsGrid.querySelectorAll('.stat-number');
                if (numbers.length >= 4) {
                    numbers[0].textContent = data.active_keys.toLocaleString();
                    numbers[1].textContent = data.rotations_30d.toLocaleString();
                    numbers[2].textContent = data.active_sessions.toLocaleString();
                    numbers[3].textContent = data.anomalies.toLocaleString();
                }
            }
        } catch (err) {
            console.error('Error loading stats:', err);
        }
    }

    async function loadKeys() {
        try {
            const res = await fetch('/api/keys');
            const result = await res.json();
            if (result.status === 'success') {
                renderKeysTable(result.data);
            }
        } catch (err) {
            console.error('Error loading keys:', err);
        }
    }

    function renderKeysTable(keys) {
        const tbody = document.querySelector('.data-table tbody');
        if (!tbody) return;
        
        tbody.innerHTML = '';
        keys.forEach(key => {
            const tr = document.createElement('tr');
            
            let statusClass = 'success';
            if (key.status === 'Revoked') statusClass = 'error';
            
            // Role logic for buttons
            let rotateDisabled = (key.status === 'Revoked' || currentRole === 'auditor') ? 'disabled' : '';
            let revokeDisabled = (key.status === 'Revoked' || currentRole === 'auditor' || currentRole === 'developer') ? 'disabled' : '';
            let deleteDisabled = (currentRole !== 'admin') ? 'disabled' : ''; // Only admin can delete

            let deleteBtnHtml = '';
            if (key.status === 'Revoked') {
                deleteBtnHtml = `<button class="btn-small" onclick="deleteKey('${key.id}')" ${deleteDisabled}><i class="fa-solid fa-trash"></i> Delete</button>`;
            }
            
            let viewBtnHtml = '';
            if (currentRole === 'admin') {
                viewBtnHtml = `<button class="btn-small btn-secondary" onclick="viewKeyMaterial('${key.id}', '${key.key_value}')" style="margin-left: 5px; padding: 2px 6px;" title="Reveal Key"><i class="fa-solid fa-eye"></i></button>`;
            }

            tr.innerHTML = `
                <td>${key.id} ${viewBtnHtml}</td>
                <td>${key.algorithm}</td>
                <td><span class="status ${statusClass}">${key.status}</span></td>
                <td>${key.created_date}</td>
                <td>
                    <button class="btn-small" onclick="rotateKey('${key.id}')" ${rotateDisabled}>
                        <i class="fa-solid fa-rotate"></i> Rotate
                    </button>
                    <button class="btn-small btn-danger" onclick="revokeKey('${key.id}')" ${revokeDisabled}>
                        <i class="fa-solid fa-ban"></i> Revoke
                    </button>
                    ${deleteBtnHtml}
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    window.viewKeyMaterial = function(keyId, keyValue) {
        if (currentRole !== 'admin') {
            alert("Access Denied: You do not have clearance to view raw cryptographic keys.");
            return;
        }
        
        const confirmView = confirm("WARNING: You are about to view raw cryptographic key material.\n\nIn a real-world Hardware Security Module (HSM), this is strictly prohibited and the key never leaves the secure enclave.\n\nFor demonstration purposes, do you wish to proceed?");
        if (confirmView) {
            prompt(`Raw Key Material for ${keyId}\nDo not share this with anyone!`, keyValue);
        }
    };

    window.rotateKey = async function(keyId) {
        if (currentRole === 'auditor') return alert("Access Denied: Auditors cannot rotate keys.");
        try {
            const res = await fetch(`/api/keys/rotate/${keyId}`, { method: 'POST' });
            const result = await res.json();
            alert(result.message);
            if (result.status === 'success') {
                loadKeys();
                loadDashboardStats();
            }
        } catch (err) {
            console.error(err);
            alert('Error rotating key.');
        }
    };

    window.revokeKey = async function(keyId) {
        if (currentRole !== 'admin') return alert("Access Denied: Only Admins can revoke keys.");
        if (!confirm(`Are you sure you want to revoke key ${keyId}? This cannot be undone.`)) return;
        try {
            const res = await fetch(`/api/keys/revoke/${keyId}`, { method: 'POST' });
            const result = await res.json();
            alert(result.message);
            if (result.status === 'success') {
                loadKeys();
                loadDashboardStats();
            }
        } catch (err) {
            console.error(err);
            alert('Error revoking key.');
        }
    };

    window.deleteKey = async function(keyId) {
        if (currentRole !== 'admin') return alert("Access Denied: Only Admins can delete keys.");
        if (!confirm(`Are you sure you want to completely delete key ${keyId}?`)) return;
        try {
            const res = await fetch(`/api/keys/${keyId}`, { method: 'DELETE' });
            const result = await res.json();
            alert(result.message);
            if (result.status === 'success') {
                loadKeys();
                loadDashboardStats();
            }
        } catch (err) {
            console.error(err);
            alert('Error deleting key.');
        }
    };

    const keyForm = document.getElementById('key-form');
    if (keyForm) {
        keyForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (currentRole === 'auditor') return alert("Access Denied: Auditors cannot generate keys.");
            
            const btn = keyForm.querySelector('button');
            const originalText = btn.innerHTML;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Generating...';
            btn.disabled = true;

            const keyName = document.getElementById('key-name').value;
            const keyAlg = document.getElementById('key-algorithm').value;
            const keyUse = document.getElementById('key-use').value;

            try {
                const response = await fetch('/api/keys/generate', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name: keyName, algorithm: keyAlg, intended_use: keyUse })
                });

                const result = await response.json();
                
                if (response.ok) {
                    alert(`${result.message}\nKey ID: ${result.data.id}`);
                    modal.classList.remove('active');
                    keyForm.reset();
                    loadKeys();
                    loadDashboardStats();
                } else {
                    alert('Failed to generate key. Please try again.');
                }
            } catch (error) {
                console.error('Error generating key:', error);
                alert('A network error occurred.');
            } finally {
                btn.innerHTML = originalText;
                btn.disabled = false;
            }
        });
    }

    // Initial load
    loadDashboardStats();
    loadKeys();
    loadAccessControl();
});
