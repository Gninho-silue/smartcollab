import { Pool } from 'pg';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

async function testTaskStatus() {
  try {
    console.log('🧪 Testing task status change...');

    // Test 1: Vérifier qu'une tâche existe
    const taskQuery = `
      SELECT id, title, status, workspace_id, created_by 
      FROM tasks 
      WHERE id = 'c4724c42-0ef3-4618-9a5b-bab0d0ea196a'
    `;

    const taskResult = await pool.query(taskQuery);

    if (taskResult.rows.length === 0) {
      console.log('❌ Task not found');
      return;
    }

    const task = taskResult.rows[0];
    console.log('✅ Task found:', {
      id: task.id,
      title: task.title,
      status: task.status,
      workspace_id: task.workspace_id,
      created_by: task.created_by,
    });

    // Test 2: Vérifier les permissions du workspace
    const workspaceQuery = `
      SELECT wm.user_id, wm.role, u.username, u.email
      FROM workspace_members wm
      JOIN users u ON wm.user_id = u.id
      WHERE wm.workspace_id = $1
    `;

    const membersResult = await pool.query(workspaceQuery, [task.workspace_id]);
    console.log('👥 Workspace members:', membersResult.rows);

    // Test 3: Tester la mise à jour du statut
    const updateQuery = `
      UPDATE tasks 
      SET status = $1, updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `;

    const updateResult = await pool.query(updateQuery, ['in_progress', task.id]);

    if (updateResult.rows.length > 0) {
      console.log('✅ Status updated successfully:', updateResult.rows[0]);
    } else {
      console.log('❌ Status update failed');
    }

    // Test 4: Restaurer le statut original
    await pool.query(updateQuery, [task.status, task.id]);
    console.log('✅ Status restored to original');
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await pool.end();
  }
}

testTaskStatus();
