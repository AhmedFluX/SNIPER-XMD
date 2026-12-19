// pm2 start ecosystem.config.cjs   (never run two copies of the same session)
module.exports = {
    apps: [{
        name: process.env.PM2_NAME || 'SNIPER-X',
        script: 'index.js',
        node_args: '--expose-gc',
        instances: 1,
        exec_mode: 'fork',
        autorestart: true,
        exp_backoff_restart_delay: 2000,
        max_memory_restart: '900M',
        kill_timeout: 8000,
        env: { NODE_ENV: 'production' }
    }]
};
