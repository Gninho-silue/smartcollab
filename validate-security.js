// validate-security.js - Quick security check
const fs = require('fs');

console.log('🔍 SmartCollab Security Validation\n');

const checks = [
    {
        name: 'Environment file exists',
        check: () => fs.existsSync('.env'),
    },
    {
        name: 'JWT_SECRET is secure',
        check: () => {
            if (!fs.existsSync('.env')) return false;
            const content = fs.readFileSync('.env', 'utf8');
            const match = content.match(/JWT_SECRET=(.+)/);
            return match && match[1].trim().length >= 64;
        },
    },
    {
        name: 'No hardcoded secrets in code',
        check: () => {
            const authFile = 'server/src/services/authService.ts';
            if (!fs.existsSync(authFile)) return true;
            const content = fs.readFileSync(authFile, 'utf8');
            return !content.includes('dev_secret') && !content.includes('fallback_secret');
        },
    }
];

let passed = 0;
checks.forEach(check => {
    const result = check.check();
    if (result) {
        console.log(`✅ ${check.name}`);
        passed++;
    } else {
        console.log(`❌ ${check.name}`);
    }
});

console.log(`\n📊 Security Score: ${passed}/${checks.length}`);
if (passed === checks.length) {
    console.log('🎉 All security checks passed!');
} else {
    console.log('⚠️  Some security issues found');
}