import { Pool } from 'pg';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

async function testTaskAccess() {
  try {
    console.log('🧪 Testing task access...');

    const taskId = 'c4724c42-0ef3-4618-9a5b-bab0d0ea196a';
    const userId = '7d44d73c-280f-41a6-a97e-11b2699badae';

    // Test de la requête checkTaskAccess
    const query = `
      SELECT t.workspace_id, wm.user_id 
      FROM tasks t
      JOIN workspace_members wm ON t.workspace_id = wm.workspace_id
      WHERE t.id = $1 AND wm.user_id = $2
    `;

    const result = await pool.query(query, [taskId, userId]);

    console.log('🔍 Query result:', result.rows);
    console.log('✅ Has access:', result.rows.length > 0);

    if (result.rows.length === 0) {
      console.log('❌ No access found. Checking details...');

      // Vérifier si la tâche existe
      const taskQuery = `SELECT id, workspace_id FROM tasks WHERE id = $1`;
      const taskResult = await pool.query(taskQuery, [taskId]);
      console.log('📋 Task:', taskResult.rows);

      // Vérifier les membres du workspace
      if (taskResult.rows.length > 0) {
        const workspaceId = taskResult.rows[0].workspace_id;
        const membersQuery = `SELECT user_id, role FROM workspace_members WHERE workspace_id = $1`;
        const membersResult = await pool.query(membersQuery, [workspaceId]);
        console.log('👥 Workspace members:', membersResult.rows);

        // Vérifier si l'utilisateur est membre
        const userMemberQuery = `SELECT * FROM workspace_members WHERE workspace_id = $1 AND user_id = $2`;
        const userMemberResult = await pool.query(userMemberQuery, [workspaceId, userId]);
        console.log('👤 User membership:', userMemberResult.rows);
      }
    }
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await pool.end();
  }
}

testTaskAccess();
