# 🏗️ Architecture Backend SmartCollab

Ce document décrit l'architecture organisée du backend SmartCollab, restructuré selon les principes MVC (
Model-View-Controller) et les bonnes pratiques de développement.

## 📁 Structure des Dossiers

```
server/src/
├── config/           # Configuration de l'application
│   ├── app.ts       # Configuration générale
│   └── database.ts  # Configuration de la base de données
├── controllers/      # Controllers (logique métier)
│   ├── analyticsController.ts
│   ├── aiController.ts
│   └── notificationController.ts
├── middlewares/      # Middlewares Express
│   ├── auth.ts      # Authentification JWT
│   └── validation.ts # Validation des données
├── routes/           # Définition des routes API
│   ├── analytics.ts
│   ├── ai.ts
│   ├── notifications.ts
│   └── index.ts     # Routes principales
├── services/         # Services métier
│   ├── aiService.ts
│   ├── analyticsService.ts
│   └── notificationService.ts
├── types/            # Types TypeScript
│   └── index.ts     # Interfaces et types
├── validators/       # Schémas de validation
│   └── schemas.ts   # Schémas Joi
├── server.ts         # Ancien serveur (à remplacer)
└── server-new.ts     # Nouveau serveur organisé
```

## 🔧 Composants de l'Architecture

### 1. **Configuration (`config/`)**

- **`app.ts`** : Configuration centralisée de l'application
- **`database.ts`** : Configuration de la base de données et Redis
- Validation automatique des variables d'environnement
- Configuration par défaut pour le développement

### 2. **Types (`types/`)**

- **`index.ts`** : Interfaces TypeScript centralisées
- Types pour les entités (User, Workspace, Message, etc.)
- Types pour les réponses API et WebSockets
- Types pour la validation et les middlewares

### 3. **Validateurs (`validators/`)**

- **`schemas.ts`** : Schémas de validation Joi
- Validation des entrées utilisateur
- Validation des paramètres de requête
- Schémas réutilisables pour toutes les routes

### 4. **Middlewares (`middlewares/`)**

- **`auth.ts`** : Authentification JWT et autorisation
- **`validation.ts`** : Validation des données avec gestion d'erreurs
- Middlewares réutilisables et configurables
- Gestion centralisée des erreurs

### 5. **Controllers (`controllers/`)**

- **`analyticsController.ts`** : Gestion des métriques et analytics
- **`aiController.ts`** : Gestion des fonctionnalités IA
- **`notificationController.ts`** : Gestion des notifications
- Logique métier séparée de la logique de routage
- Gestion d'erreurs standardisée

### 6. **Routes (`routes/`)**

- **`analytics.ts`** : Routes pour l'API analytics
- **`ai.ts`** : Routes pour l'API IA
- **`notifications.ts`** : Routes pour l'API notifications
- **`index.ts`** : Regroupement et configuration des routes
- Middlewares appliqués de manière cohérente

### 7. **Services (`services/`)**

- **`aiService.ts`** : Logique métier pour l'IA
- **`analyticsService.ts`** : Logique métier pour les analytics
- **`notificationService.ts`** : Logique métier pour les notifications
- Couche d'abstraction pour la logique métier
- Réutilisables par les controllers

## 🚀 Avantages de la Nouvelle Architecture

### **Séparation des Responsabilités**

- **Controllers** : Gestion des requêtes HTTP et réponses
- **Services** : Logique métier et accès aux données
- **Routes** : Définition des endpoints API
- **Middlewares** : Logique transversale (auth, validation)

### **Maintenabilité**

- Code organisé et facile à naviguer
- Réutilisation des composants
- Tests unitaires simplifiés
- Débogage facilité

### **Scalabilité**

- Ajout facile de nouvelles fonctionnalités
- Middlewares configurables
- Services modulaires
- Architecture extensible

### **Sécurité**

- Validation centralisée des données
- Authentification JWT robuste
- Middlewares de sécurité
- Gestion d'erreurs sécurisée

## 🔄 Migration depuis l'Ancienne Architecture

### **Étapes de Migration**

1. **Backup** : Sauvegarder l'ancien `server.ts`
2. **Test** : Tester le nouveau serveur `server-new.ts`
3. **Remplacement** : Remplacer `server.ts` par `server-new.ts`
4. **Validation** : Vérifier que toutes les fonctionnalités marchent

### **Commandes de Migration**

```bash
# 1. Tester le nouveau serveur
npm run dev:new

# 2. Vérifier les logs et fonctionnalités
# 3. Remplacer l'ancien serveur
mv server.ts server-old.ts
mv server-new.ts server.ts

# 4. Redémarrer
npm run dev
```

## 📋 Bonnes Pratiques Implémentées

### **Validation des Données**

- Schémas Joi pour toutes les entrées
- Validation des paramètres, query et body
- Messages d'erreur standardisés
- Gestion des erreurs de validation

### **Gestion des Erreurs**

- Middleware global de gestion d'erreurs
- Logs structurés et informatifs
- Réponses d'erreur cohérentes
- Gestion des erreurs asynchrones

### **Sécurité**

- Helmet pour les en-têtes de sécurité
- Rate limiting configurable
- CORS configuré et sécurisé
- Validation des tokens JWT

### **Performance**

- Middlewares optimisés
- Gestion des connexions WebSocket
- Métriques Prometheus intégrées
- Configuration Redis pour le cache

## 🧪 Tests et Développement

### **Structure des Tests**

```
server/tests/
├── unit/           # Tests unitaires
│   ├── controllers/
│   ├── services/
│   └── middlewares/
├── integration/    # Tests d'intégration
└── e2e/           # Tests end-to-end
```

### **Commandes de Test**

```bash
# Tests unitaires
npm run test:unit

# Tests d'intégration
npm run test:integration

# Tests complets
npm test

# Tests avec coverage
npm run test:coverage
```

## 📊 Monitoring et Observabilité

### **Métriques Prometheus**

- Métriques de performance HTTP
- Métriques des WebSockets
- Métriques de base de données
- Métriques personnalisées

### **Logs Structurés**

- Winston pour la gestion des logs
- Niveaux de log configurables
- Format JSON pour l'analyse
- Rotation des fichiers de log

### **Health Checks**

- Endpoint `/health` pour la surveillance
- Vérification des services
- Statut de la base de données
- Métriques de santé système

## 🔮 Évolutions Futures

### **Fonctionnalités Prévues**

- **Cache Layer** : Redis pour les données fréquemment accédées
- **Queue System** : Bull pour les tâches asynchrones
- **API Documentation** : Swagger/OpenAPI
- **GraphQL** : Alternative à REST pour les requêtes complexes

### **Améliorations Techniques**

- **Microservices** : Séparation en services indépendants
- **Event Sourcing** : Traçabilité complète des événements
- **CQRS** : Séparation lecture/écriture
- **Circuit Breaker** : Gestion de la résilience

## 📚 Ressources et Références

### **Documentation**

- [Express.js](https://expressjs.com/)
- [Socket.io](https://socket.io/)
- [Joi Validation](https://joi.dev/)
- [TypeScript](https://www.typescriptlang.org/)

### **Bonnes Pratiques**

- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)
- [Express.js Security](https://expressjs.com/en/advanced/best-practices-security.html)
- [WebSocket Best Practices](https://websocket.org/echo.html)

---

**Cette architecture suit les principes SOLID et les bonnes pratiques de développement Node.js/TypeScript, garantissant
un code maintenable, scalable et sécurisé.**
