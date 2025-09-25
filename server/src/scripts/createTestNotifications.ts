import { pgPool } from '../config/database';
import { v4 as uuidv4 } from 'uuid';

async function createTestNotifications() {
  try {
    console.log('🚀 Création des notifications de test...');

    // Vérifier s'il y a des utilisateurs
    const usersResult = await pgPool.query('SELECT id FROM users LIMIT 1');
    if (usersResult.rows.length === 0) {
      console.log("❌ Aucun utilisateur trouvé. Créez d'abord un utilisateur.");
      return;
    }

    const userId = usersResult.rows[0].id;
    console.log(`✅ Utilisateur trouvé: ${userId}`);

    // Vérifier s'il y a des workspaces
    const workspacesResult = await pgPool.query('SELECT id FROM workspaces LIMIT 1');
    if (workspacesResult.rows.length === 0) {
      console.log("❌ Aucun workspace trouvé. Créez d'abord un workspace.");
      return;
    }

    const workspaceId = workspacesResult.rows[0].id;
    console.log(`✅ Workspace trouvé: ${workspaceId}`);

    // Créer des notifications de test
    const testNotifications = [
      {
        id: uuidv4(),
        user_id: userId,
        workspace_id: workspaceId,
        type: 'info',
        title: 'Bienvenue sur SmartCollab ! 🎉',
        content:
          'Votre espace de travail collaboratif est prêt. Commencez à organiser vos projets !',
        priority: 'medium',
        read: false,
        action_required: false,
        action_url: null,
        metadata: JSON.stringify({ category: 'welcome', source: 'system' }),
        created_at: new Date(),
        expires_at: null,
      },
      {
        id: uuidv4(),
        user_id: userId,
        workspace_id: workspaceId,
        type: 'task_reminder',
        title: 'Tâche en retard ⏰',
        content:
          'Vous avez une tâche qui devait être terminée hier. Vérifiez votre tableau de bord.',
        priority: 'high',
        read: false,
        action_required: true,
        action_url: '/tasks',
        metadata: JSON.stringify({ category: 'reminder', source: 'system' }),
        created_at: new Date(Date.now() - 24 * 60 * 60 * 1000), // Hier
        expires_at: null,
      },
      {
        id: uuidv4(),
        user_id: userId,
        workspace_id: workspaceId,
        type: 'collaboration_request',
        title: 'Nouvelle demande de collaboration 🤝',
        content: 'Marie a demandé à rejoindre votre projet "Marketing Q4". Acceptez ou refusez.',
        priority: 'medium',
        read: false,
        action_required: true,
        action_url: '/collaboration/requests',
        metadata: JSON.stringify({
          category: 'collaboration',
          source: 'user',
          requester: 'marie@example.com',
        }),
        created_at: new Date(Date.now() - 2 * 60 * 60 * 1000), // Il y a 2h
        expires_at: null,
      },
      {
        id: uuidv4(),
        user_id: userId,
        workspace_id: workspaceId,
        type: 'ai_insight',
        title: 'Insight IA : Optimisation du temps ⚡',
        content:
          'Basé sur votre activité, nous recommandons de planifier vos tâches importantes entre 9h et 11h.',
        priority: 'low',
        read: false,
        action_required: false,
        action_url: '/insights',
        metadata: JSON.stringify({ category: 'ai', source: 'ai_engine', confidence: 0.85 }),
        created_at: new Date(Date.now() - 6 * 60 * 60 * 1000), // Il y a 6h
        expires_at: null,
      },
      {
        id: uuidv4(),
        user_id: userId,
        workspace_id: workspaceId,
        type: 'success',
        title: 'Objectif atteint ! 🎯',
        content:
          "Félicitations ! Vous avez terminé 5 tâches aujourd'hui, dépassant votre objectif quotidien.",
        priority: 'medium',
        read: false,
        action_required: false,
        action_url: '/analytics',
        metadata: JSON.stringify({ category: 'achievement', source: 'system', tasks_completed: 5 }),
        created_at: new Date(),
        expires_at: null,
      },
    ];

    // Insérer les notifications
    for (const notification of testNotifications) {
      const insertQuery = `
        INSERT INTO notifications (
          id, user_id, workspace_id, type, title, content, priority, 
          read, action_required, action_url, metadata, created_at, expires_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        ON CONFLICT (id) DO NOTHING
      `;

      await pgPool.query(insertQuery, [
        notification.id,
        notification.user_id,
        notification.workspace_id,
        notification.type,
        notification.title,
        notification.content,
        notification.priority,
        notification.read,
        notification.action_required,
        notification.action_url,
        notification.metadata,
        notification.created_at,
        notification.expires_at,
      ]);

      console.log(`✅ Notification créée: ${notification.title}`);
    }

    // Vérifier le nombre total de notifications
    const countResult = await pgPool.query(
      'SELECT COUNT(*) as total FROM notifications WHERE user_id = $1',
      [userId]
    );
    console.log(`📊 Total des notifications pour l'utilisateur: ${countResult.rows[0].total}`);

    console.log('🎉 Notifications de test créées avec succès !');
  } catch (error) {
    console.error('❌ Erreur lors de la création des notifications:', error);
  } finally {
    await pgPool.end();
  }
}

// Exécuter le script
createTestNotifications();
