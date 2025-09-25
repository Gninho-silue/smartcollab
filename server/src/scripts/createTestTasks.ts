import { Pool } from 'pg';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';

// Load environment variables
dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

async function createTestTasks() {
  try {
    console.log('🧪 Creating test tasks for pagination...');

    const workspaceId = 'd4d1b4e8-2f9c-4a47-8a61-368a949f021b';
    const userId = '7d44d73c-280f-41a6-a97e-11b2699badae';

    const testTasks = [
      {
        title: 'Task 1 - Urgent Priority',
        description: 'This is an urgent task for testing pagination',
        status: 'todo',
        priority: 'urgent',
        estimated_time: 120,
      },
      {
        title: 'Task 2 - High Priority',
        description: 'This is a high priority task',
        status: 'in_progress',
        priority: 'high',
        estimated_time: 90,
      },
      {
        title: 'Task 3 - Medium Priority',
        description: 'This is a medium priority task',
        status: 'todo',
        priority: 'medium',
        estimated_time: 60,
      },
      {
        title: 'Task 4 - Low Priority',
        description: 'This is a low priority task',
        status: 'review',
        priority: 'low',
        estimated_time: 30,
      },
      {
        title: 'Task 5 - Another Urgent',
        description: 'Another urgent task',
        status: 'todo',
        priority: 'urgent',
        estimated_time: 180,
      },
      {
        title: 'Task 6 - Completed Task',
        description: 'This task is already completed',
        status: 'done',
        priority: 'medium',
        estimated_time: 45,
      },
      {
        title: 'Task 7 - High Priority In Progress',
        description: 'High priority task in progress',
        status: 'in_progress',
        priority: 'high',
        estimated_time: 75,
      },
      {
        title: 'Task 8 - Medium Priority Review',
        description: 'Medium priority task under review',
        status: 'review',
        priority: 'medium',
        estimated_time: 50,
      },
      {
        title: 'Task 9 - Low Priority Todo',
        description: 'Low priority task to do',
        status: 'todo',
        priority: 'low',
        estimated_time: 20,
      },
      {
        title: 'Task 10 - Final Task',
        description: 'Final test task',
        status: 'todo',
        priority: 'medium',
        estimated_time: 40,
      },
    ];

    for (const taskData of testTasks) {
      const taskId = uuidv4();

      const query = `
        INSERT INTO tasks (
          id, workspace_id, title, description, status, priority, 
          created_by, estimated_time, tags, metadata, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
      `;

      await pool.query(query, [
        taskId,
        workspaceId,
        taskData.title,
        taskData.description,
        taskData.status,
        taskData.priority,
        userId,
        taskData.estimated_time,
        ['test', 'pagination'],
        { test: true, pagination: true },
      ]);

      console.log(`✅ Created: ${taskData.title}`);
    }

    console.log('🎉 Test tasks created successfully!');

    // Vérifier le total
    const countQuery = `SELECT COUNT(*) as total FROM tasks WHERE workspace_id = $1`;
    const countResult = await pool.query(countQuery, [workspaceId]);
    console.log(`📊 Total tasks in workspace: ${countResult.rows[0].total}`);
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await pool.end();
  }
}

createTestTasks();
