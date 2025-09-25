import { pgPool } from '../config/database';
import { v4 as uuidv4 } from 'uuid';

async function createTestWorkspace() {
  try {
    console.log('🚀 Création du workspace de test...');

    // Vérifier s'il y a des utilisateurs
    const usersResult = await pgPool.query('SELECT id FROM users LIMIT 1');
    if (usersResult.rows.length === 0) {
      console.log("❌ Aucun utilisateur trouvé. Créez d'abord un utilisateur.");
      return;
    }

    const userId = usersResult.rows[0].id;
    console.log(`✅ Utilisateur trouvé: ${userId}`);

    // Créer un workspace de test
    const workspaceId = uuidv4();
    const insertQuery = `
      INSERT INTO workspaces (
        id, name, description, owner_id, settings, ai_insights
      ) VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (id) DO NOTHING
    `;

    await pgPool.query(insertQuery, [
      workspaceId,
      'Workspace Principal',
      'Espace de travail principal pour la collaboration et la gestion de projets',
      userId,
      JSON.stringify({
        aiInsightsEnabled: true,
        notificationsEnabled: true,
        focusModeEnabled: true,
        collaborationEnabled: true,
        maxMembers: 50,
        privacy: 'private',
      }),
      JSON.stringify({
        insightsEnabled: true,
        productivityTracking: true,
        collaborationAnalytics: true,
      }),
    ]);

    console.log(`✅ Workspace créé: ${workspaceId}`);

    // Ajouter l'utilisateur comme membre du workspace
    const memberQuery = `
      INSERT INTO workspace_members (
        workspace_id, user_id, role, permissions
      ) VALUES ($1, $2, $3, $4)
      ON CONFLICT (workspace_id, user_id) DO NOTHING
    `;

    await pgPool.query(memberQuery, [
      workspaceId,
      userId,
      'admin',
      JSON.stringify({
        canInvite: true,
        canManageMembers: true,
        canEditWorkspace: true,
        canDeleteWorkspace: true,
      }),
    ]);

    console.log(`✅ Utilisateur ajouté comme admin du workspace`);

    // Vérifier le workspace créé
    const workspaceResult = await pgPool.query('SELECT * FROM workspaces WHERE id = $1', [
      workspaceId,
    ]);
    console.log(`📊 Workspace créé:`, workspaceResult.rows[0]);

    console.log('🎉 Workspace de test créé avec succès !');
  } catch (error) {
    console.error('❌ Erreur lors de la création du workspace:', error);
  } finally {
    await pgPool.end();
  }
}

// Exécuter le script
createTestWorkspace();
