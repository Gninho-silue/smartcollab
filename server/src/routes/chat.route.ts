import { Router } from 'express';
import { ChatController } from '../controllers/chat.controller';
import { authenticateToken } from '../middlewares/auth';
import { asyncWrapper } from '../middlewares/errorHandler';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

// Chat room routes
router.post('/rooms', asyncWrapper(ChatController.createChatRoom));
router.get('/workspaces/:workspaceId/rooms', asyncWrapper(ChatController.getWorkspaceChatRooms));
router.post('/rooms/:roomId/join', asyncWrapper(ChatController.joinChatRoom));
router.post('/rooms/:roomId/leave', asyncWrapper(ChatController.leaveChatRoom));
router.put('/rooms/:roomId', asyncWrapper(ChatController.updateChatRoom));
router.delete('/rooms/:roomId', asyncWrapper(ChatController.deleteChatRoom));
router.get('/rooms/:roomId/members', asyncWrapper(ChatController.getChatRoomMembers));

// Chat message routes
router.post('/rooms/:roomId/messages', asyncWrapper(ChatController.sendMessage));
router.get('/rooms/:roomId/messages', asyncWrapper(ChatController.getRoomMessages));
router.put('/messages/:messageId', asyncWrapper(ChatController.editMessage));
router.delete('/messages/:messageId', asyncWrapper(ChatController.deleteMessage));

// 🚀 NEW ROUTE WITH PAGINATION
// Get room messages with pagination
router.get(
  '/rooms/:roomId/messages/paginated',
  asyncWrapper(ChatController.getRoomMessagesPaginated)
);

export default router;
