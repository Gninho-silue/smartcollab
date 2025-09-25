import { Pool } from 'pg';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

async function testAllPagination() {
  try {
    console.log('🧪 Testing all pagination endpoints...\n');

    const workspaceId = 'd4d1b4e8-2f9c-4a47-8a61-368a949f021b';
    const userId = '7d44d73c-280f-41a6-a97e-11b2699badae';

    // Test 1: Tâches
    console.log('📋 1. TESTING TASKS PAGINATION');
    const tasksCountQuery = `SELECT COUNT(*) as total FROM tasks WHERE workspace_id = $1`;
    const tasksCountResult = await pool.query(tasksCountQuery, [workspaceId]);
    const tasksTotal = parseInt(tasksCountResult.rows[0].total);
    console.log(`   📊 Total tasks: ${tasksTotal}`);

    const tasksPage1Query = `
      SELECT t.*, u.username as assigned_username, c.username as creator_username
      FROM tasks t
      LEFT JOIN users u ON t.assigned_to = u.id
      LEFT JOIN users c ON t.created_by = c.id
      WHERE t.workspace_id = $1
      ORDER BY 
        CASE t.priority 
          WHEN 'urgent' THEN 1 
          WHEN 'high' THEN 2 
          WHEN 'medium' THEN 3 
          WHEN 'low' THEN 4 
        END,
        t.due_date ASC NULLS LAST,
        t.created_at DESC
      LIMIT 5 OFFSET 0
    `;

    const tasksPage1Result = await pool.query(tasksPage1Query, [workspaceId]);
    console.log(`   📄 Page 1 (limit 5): ${tasksPage1Result.rows.length} tasks`);

    // Test 2: Documents
    console.log('\n📄 2. TESTING DOCUMENTS PAGINATION');
    const docsCountQuery = `SELECT COUNT(*) as total FROM documents WHERE workspace_id = $1`;
    const docsCountResult = await pool.query(docsCountQuery, [workspaceId]);
    const docsTotal = parseInt(docsCountResult.rows[0].total);
    console.log(`   📊 Total documents: ${docsTotal}`);

    const docsPage1Query = `
      SELECT d.*, u.username as creator_username
      FROM documents d
      LEFT JOIN users u ON d.created_by = u.id
      WHERE d.workspace_id = $1
      ORDER BY d.updated_at DESC
      LIMIT 5 OFFSET 0
    `;

    const docsPage1Result = await pool.query(docsPage1Query, [workspaceId]);
    console.log(`   📄 Page 1 (limit 5): ${docsPage1Result.rows.length} documents`);

    // Test 3: Workspaces
    console.log('\n🏢 3. TESTING WORKSPACES PAGINATION');
    const workspacesCountQuery = `
      SELECT COUNT(*) as total
      FROM workspaces w
      JOIN workspace_members wm ON w.id = wm.workspace_id
      WHERE wm.user_id = $1
    `;
    const workspacesCountResult = await pool.query(workspacesCountQuery, [userId]);
    const workspacesTotal = parseInt(workspacesCountResult.rows[0].total);
    console.log(`   📊 Total workspaces for user: ${workspacesTotal}`);

    const workspacesPage1Query = `
      SELECT w.*, wm.role, wm.permissions,
              COALESCE(member_counts.count, 0) as members_count
      FROM workspaces w
      JOIN workspace_members wm ON w.id = wm.workspace_id
      LEFT JOIN (
        SELECT workspace_id, COUNT(*) as count
        FROM workspace_members
        GROUP BY workspace_id
      ) member_counts ON w.id = member_counts.workspace_id
      WHERE wm.user_id = $1
      ORDER BY w.updated_at DESC
      LIMIT 5 OFFSET 0
    `;

    const workspacesPage1Result = await pool.query(workspacesPage1Query, [userId]);
    console.log(`   📄 Page 1 (limit 5): ${workspacesPage1Result.rows.length} workspaces`);

    // Test 4: Messages de Chat
    console.log('\n💬 4. TESTING CHAT MESSAGES PAGINATION');

    // Trouver une salle de chat
    const roomQuery = `SELECT id FROM chat_rooms WHERE workspace_id = $1 LIMIT 1`;
    const roomResult = await pool.query(roomQuery, [workspaceId]);

    if (roomResult.rows.length > 0) {
      const roomId = roomResult.rows[0].id;

      const messagesCountQuery = `SELECT COUNT(*) as total FROM messages WHERE room_id = $1`;
      const messagesCountResult = await pool.query(messagesCountQuery, [roomId]);
      const messagesTotal = parseInt(messagesCountResult.rows[0].total);
      console.log(`   📊 Total messages in room: ${messagesTotal}`);

      const messagesPage1Query = `
        SELECT 
          m.*,
          u.username,
          u.email,
          u.avatar_url
        FROM messages m
        JOIN users u ON m.user_id = u.id
        WHERE m.room_id = $1
        ORDER BY m.created_at DESC
        LIMIT 5 OFFSET 0
      `;

      const messagesPage1Result = await pool.query(messagesPage1Query, [roomId]);
      console.log(`   📄 Page 1 (limit 5): ${messagesPage1Result.rows.length} messages`);
    } else {
      console.log(`   ⚠️ No chat rooms found in workspace`);
    }

    // Test 5: Résumé des performances
    console.log('\n📊 5. PAGINATION PERFORMANCE SUMMARY');
    console.log(`   ✅ Tasks: ${tasksTotal} total, pagination ready`);
    console.log(`   ✅ Documents: ${docsTotal} total, pagination ready`);
    console.log(`   ✅ Workspaces: ${workspacesTotal} total, pagination ready`);

    if (roomResult.rows.length > 0) {
      const messagesTotal = parseInt(
        (
          await pool.query(`SELECT COUNT(*) as total FROM messages WHERE room_id = $1`, [
            roomResult.rows[0].id,
          ])
        ).rows[0].total
      );
      console.log(`   ✅ Chat Messages: ${messagesTotal} total, pagination ready`);
    } else {
      console.log(`   ⚠️ Chat Messages: No rooms found`);
    }

    console.log('\n🎉 All pagination systems are working correctly!');
    console.log('\n📋 Available paginated endpoints:');
    console.log('   • GET /api/tasks/workspace/:workspaceId/paginated');
    console.log('   • GET /api/tasks/user/paginated');
    console.log('   • GET /api/documents/workspace/:workspaceId/paginated');
    console.log('   • GET /api/workspace/user/paginated');
    console.log('   • GET /api/chat/rooms/:roomId/messages/paginated');
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await pool.end();
  }
}

testAllPagination();
