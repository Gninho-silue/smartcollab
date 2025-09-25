import { Pool } from 'pg';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

async function testPagination() {
  try {
    console.log('🧪 Testing pagination...');

    const workspaceId = 'd4d1b4e8-2f9c-4a47-8a61-368a949f021b';

    // Test 1: Compter le total des tâches
    const countQuery = `
      SELECT COUNT(*) as total
      FROM tasks t
      WHERE t.workspace_id = $1
    `;

    const countResult = await pool.query(countQuery, [workspaceId]);
    const total = parseInt(countResult.rows[0].total);
    console.log(`📊 Total tasks in workspace: ${total}`);

    // Test 2: Pagination page 1 (limit 5)
    const page1Query = `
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

    const page1Result = await pool.query(page1Query, [workspaceId]);
    console.log(`📄 Page 1 (limit 5): ${page1Result.rows.length} tasks`);
    page1Result.rows.forEach((task, index) => {
      console.log(`  ${index + 1}. ${task.title} (${task.status}) - ${task.priority}`);
    });

    // Test 3: Pagination page 2 (limit 5)
    const page2Query = `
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
      LIMIT 5 OFFSET 5
    `;

    const page2Result = await pool.query(page2Query, [workspaceId]);
    console.log(`📄 Page 2 (limit 5): ${page2Result.rows.length} tasks`);
    page2Result.rows.forEach((task, index) => {
      console.log(`  ${index + 1}. ${task.title} (${task.status}) - ${task.priority}`);
    });

    // Test 4: Calcul des métadonnées de pagination
    const limit = 5;
    const page = 2;
    const totalPages = Math.ceil(total / limit);
    const hasNext = page < totalPages;
    const hasPrev = page > 1;

    console.log(`📊 Pagination metadata:`);
    console.log(`  - Page: ${page}`);
    console.log(`  - Limit: ${limit}`);
    console.log(`  - Total: ${total}`);
    console.log(`  - Total Pages: ${totalPages}`);
    console.log(`  - Has Next: ${hasNext}`);
    console.log(`  - Has Prev: ${hasPrev}`);

    // Test 5: Test avec filtres
    const filteredQuery = `
      SELECT COUNT(*) as total
      FROM tasks t
      WHERE t.workspace_id = $1 AND t.status = 'todo'
    `;

    const filteredCountResult = await pool.query(filteredQuery, [workspaceId]);
    const filteredTotal = parseInt(filteredCountResult.rows[0].total);
    console.log(`🔍 Filtered tasks (status='todo'): ${filteredTotal}`);
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await pool.end();
  }
}

testPagination();
