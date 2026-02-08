import prisma from '../db';
import { NotificationService, NotificationResult } from '../services/notification';
import { ErrorHandler, ErrorType, ErrorSeverity, AppError } from '../utils/error-handler';

export interface GiftCardData {
  amount: number;
  recipientName: string;
  recipientEmail?: string;
  recipientPhone?: string;
  senderName: string;
  senderEmail?: string;
  senderPhone?: string;
  sendCopyToSender?: boolean;
  personalMessage?: string;
  paymentIntentId: string;
  inventoryId?: string;
  organizationId?: string;
  giftCardCode?: string;
  sendScheduleTime?: Date;
  deliveryTime?: string;
  expiresAt?: Date;
  giftCardUrl?: string;
}

export interface GiftCardCreationResult {
  giftCard: {
    id: string;
    code: string;
    amount: number;
    recipientName: string;
    // Optional: email is not required for phone-only flows
    recipientEmail?: string;
    recipientPhone?: string;
    senderName: string;
    senderEmail?: string;
    senderPhone?: string;
    personalMessage?: string;
    paymentIntentId: string;
    createdAt: Date;
  };
  notificationResult: NotificationResult;
}

export class GiftCardService {
  /**
   * Generate a unique numeric gift card code
   * Format: 12-digit number (timestamp-based with random suffix)
   */
  static generateGiftCardCode(): string {
    // Get current timestamp in milliseconds
    const timestamp = Date.now();
    
    // Generate a random 3-digit suffix for additional uniqueness
    const randomSuffix = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    
    // Combine timestamp with random suffix to create a 12-digit code
    const baseCode = timestamp.toString() + randomSuffix;
    
    // Ensure it's exactly 12 digits by taking the last 12 digits
    const code = baseCode.slice(-12);
    
    return code;
  }

  /**
   * Format gift card code for display (adds dashes for readability)
   * Example: 123456789012 -> 1234-5678-9012
   */
  static formatGiftCardCode(code: string): string {
    if (code.length !== 12 || !/^\d{12}$/.test(code)) {
      return code; // Return as-is if not 12 digits
    }
    return `${code.slice(0, 4)}-${code.slice(4, 8)}-${code.slice(8, 12)}`;
  }

  /**
   * Remove formatting from gift card code
   * Example: 1234-5678-9012 -> 123456789012
   */
  static unformatGiftCardCode(formattedCode: string): string {
    return formattedCode.replace(/[-\s]/g, '');
  }

  /**
   * Generate a unique gift card code with database uniqueness check
   */
  static async generateUniqueGiftCardCode(): Promise<string> {
    let attempts = 0;
    const maxAttempts = 10;
    
    while (attempts < maxAttempts) {
      const code = this.generateGiftCardCode();
      
      // Check if code already exists in database
      const existingCard = await prisma.gift_card.findUnique({
        where: { code },
      });
      
      if (!existingCard) {
        console.log('✅ [GiftCardService] Generated unique code:', code);
        return code;
      }
      
      attempts++;
      console.log(`🔄 [GiftCardService] Code ${code} already exists, retrying... (attempt ${attempts}/${maxAttempts})`);
    }
    
    // If we couldn't generate a unique code after max attempts, throw an error
    throw new AppError(
      'Unable to generate unique gift card code after maximum attempts',
      ErrorType.INTERNAL,
      ErrorSeverity.HIGH,
      500,
      false,
      { maxAttempts }
    );
  }

  /**
   * Validate gift card data
   */
  private static validateGiftCardData(data: GiftCardData): void {
    if (!data.amount || data.amount < 10 || data.amount > 500) {
      throw new AppError(
        'Gift card amount must be between $10 and $500',
        ErrorType.VALIDATION,
        ErrorSeverity.MEDIUM,
        400,
        true,
        { amount: data.amount }
      );
    }

    if (!data.recipientName || data.recipientName.trim().length < 2) {
      throw new AppError(
        'Recipient name is required and must be at least 2 characters',
        ErrorType.VALIDATION,
        ErrorSeverity.MEDIUM,
        400,
        true,
        { recipientName: data.recipientName }
      );
    }

    // Require at least one contact method (email or phone)
    const hasEmail = !!data.recipientEmail && data.recipientEmail.includes('@');
    const hasPhone = !!data.recipientPhone && data.recipientPhone.trim().length > 0;
    if (!hasEmail && !hasPhone) {
      throw new AppError(
        'Provide at least one contact method: recipient email or phone',
        ErrorType.VALIDATION,
        ErrorSeverity.MEDIUM,
        400,
        true,
        { recipientEmail: data.recipientEmail, recipientPhone: data.recipientPhone }
      );
    }

    if (!data.senderName || data.senderName.trim().length < 2) {
      throw new AppError(
        'Sender name is required and must be at least 2 characters',
        ErrorType.VALIDATION,
        ErrorSeverity.MEDIUM,
        400,
        true,
        { senderName: data.senderName }
      );
    }

    if (!data.paymentIntentId) {
      throw new AppError(
        'Payment intent ID is required',
        ErrorType.VALIDATION,
        ErrorSeverity.HIGH,
        400,
        true,
        { paymentIntentId: data.paymentIntentId }
      );
    }
  }

  /**
   * Create a gift card with notifications
   */
  static async createGiftCardWithNotifications(data: GiftCardData): Promise<GiftCardCreationResult> {
    console.log('🎁 [GiftCardService] Starting gift card creation process...');
      console.log('📋 [GiftCardService] Input data:', {
        amount: data.amount,
      recipientEmail: data.recipientEmail,
        recipientName: data.recipientName,
        senderName: data.senderName,
        paymentIntentId: data.paymentIntentId,
        inventoryId: data.inventoryId,
        organizationId: data.organizationId,
        hasPersonalMessage: !!data.personalMessage,
        hasRecipientPhone: !!data.recipientPhone
      });

    try {
      // Validate input data
      console.log('✅ [GiftCardService] Validating input data...');
      this.validateGiftCardData(data);
      console.log('✅ [GiftCardService] Input data validation passed');

      // Generate unique gift card code
      console.log('🔢 [GiftCardService] Generating unique gift card code...');
      const code = await this.generateUniqueGiftCardCode();
      console.log('✅ [GiftCardService] Generated unique code:', code);

      // Check organization ID
      const orgId = data.organizationId || process.env.ORGANIZATION_ID;
      console.log('🏢 [GiftCardService] Using organization ID:', orgId);

      // Create gift card in database
      console.log('💾 [GiftCardService] Creating gift card in database...');
      const giftCardData = {
        code: data.giftCardCode || code, // Use provided code or generate new one
        amount: data.amount,
        balance: data.amount,
        recipientName: data.recipientName,
        recipientEmail: data.recipientEmail,
        recipientPhone: data.recipientPhone,
        senderName: data.senderName,
        senderEmail: data.senderEmail,
        senderPhone: data.senderPhone,
        sendCopyToSender: data.sendCopyToSender,
        personalMessage: data.personalMessage,
        paymentIntentId: data.paymentIntentId,
        status: 'pending',
        inventory_id: data.inventoryId,
        organizationId: orgId,
        sendScheduleTime: data.sendScheduleTime,
        deliveryTime: data.deliveryTime,
        expiresAt: data.expiresAt,
        giftCardUrl: data.giftCardUrl,
      };
      console.log('📝 [GiftCardService] Gift card data to create:', giftCardData);

      const giftCard = await prisma.gift_card.create({
        data: giftCardData,
      }).catch((dbError) => {
        console.error('💥 [DATABASE ERROR] Failed to create gift card in database:', {
          error: dbError.message,
          code: dbError.code,
          meta: dbError.meta,
          clientVersion: dbError.clientVersion,
          giftCardData: giftCardData,
          timestamp: new Date().toISOString(),
          operation: 'prisma.gift_card.create'
        });
        
        // Log specific database constraint errors
        if (dbError.code === 'P2002') {
          console.error('🔒 [DATABASE ERROR] Unique constraint violation:', {
            constraint: dbError.meta?.target,
            conflictingFields: dbError.meta?.target,
            attemptedData: giftCardData
          });
        } else if (dbError.code === 'P2003') {
          console.error('🔗 [DATABASE ERROR] Foreign key constraint violation:', {
            constraint: dbError.meta?.field_name,
            foreignKey: dbError.meta?.field_name,
            organizationId: giftCardData.organizationId,
            inventoryId: giftCardData.inventory_id
          });
        } else if (dbError.code === 'P2025') {
          console.error('🚫 [DATABASE ERROR] Record not found for operation:', {
            cause: dbError.meta?.cause,
            operation: 'gift_card.create'
          });
        }
        
        throw dbError;
      });

      console.log('✅ [GiftCardService] Gift card created successfully in database:', {
        id: giftCard.id,
        code: giftCard.code,
        amount: giftCard.amount,
        status: giftCard.status,
        createdAt: giftCard.createdAt
      });

      // Send notifications unless scheduled for later
      let notificationResult: NotificationResult;
      if (giftCard.sendScheduleTime) {
        console.log('⏳ [GiftCardService] Gift card scheduled; skipping notifications for now:', {
          id: giftCard.id,
          sendScheduleTime: giftCard.sendScheduleTime?.toISOString()
        });
        notificationResult = { success: true, errors: [] };
      } else {
        console.log('📧 [GiftCardService] Sending notifications for gift card:', giftCard.id);
        try {
          notificationResult = await NotificationService.sendGiftCardNotifications(giftCard.id);
          console.log('✅ [GiftCardService] Notifications sent successfully:', notificationResult);
        } catch (error) {
          // Log notification error but don't fail the gift card creation
          console.error('❌ [GiftCardService] Failed to send notifications for gift card:', giftCard.id, error);
          notificationResult = {
            success: false,
            errors: ['Failed to send notifications'],
          };
        }
      }

      const result = {
        giftCard: {
          id: giftCard.id,
          code: giftCard.code,
          amount: Number(giftCard.amount),
          recipientName: giftCard.recipientName,
          recipientEmail: giftCard.recipientEmail ?? undefined,
          recipientPhone: giftCard.recipientPhone || undefined,
          senderName: giftCard.senderName,
          senderEmail: giftCard.senderEmail || undefined,
          senderPhone: giftCard.senderPhone || undefined,
          personalMessage: giftCard.personalMessage || undefined,
          paymentIntentId: giftCard.paymentIntentId,
          createdAt: giftCard.createdAt,
        },
        notificationResult,
      };

      console.log('🎉 [GiftCardService] Gift card creation process completed successfully');
      console.log('📊 [GiftCardService] Final result:', {
        giftCardId: result.giftCard.id,
        giftCardCode: result.giftCard.code,
        notificationSuccess: result.notificationResult.success
      });

      return result;

    } catch (error) {
      console.error('❌ [GiftCardService] Gift card creation failed:', error);
      console.error('📋 [GiftCardService] Failed with data:', {
        amount: data.amount,
        recipientEmail: data.recipientEmail,
        paymentIntentId: data.paymentIntentId,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
        errorStack: error instanceof Error ? error.stack : undefined
      });

      throw await ErrorHandler.handleError(error, {
        service: 'gift-card',
        operation: 'createGiftCardWithNotifications',
        data: {
          amount: data.amount,
          recipientEmail: data.recipientEmail,
          paymentIntentId: data.paymentIntentId,
        },
      });
    }
  }

  /**
   * Get gift card by ID
   */
  static async getGiftCardById(id: string) {
    try {
      console.log('🔍 [GiftCardService] Fetching gift card by ID:', id);
      
      const giftCard = await prisma.gift_card.findUnique({
        where: { id },
      }).catch((dbError) => {
        console.error('💥 [DATABASE ERROR] Failed to fetch gift card by ID:', {
          error: dbError.message,
          code: dbError.code,
          meta: dbError.meta,
          giftCardId: id,
          timestamp: new Date().toISOString(),
          operation: 'prisma.gift_card.findUnique'
        });
        throw dbError;
      });

      if (!giftCard) {
        console.warn('⚠️ [GiftCardService] Gift card not found in database:', { giftCardId: id });
        throw new AppError(
          'Gift card not found',
          ErrorType.NOT_FOUND,
          ErrorSeverity.MEDIUM,
          404,
          true,
          { giftCardId: id }
        );
      }

      console.log('✅ [GiftCardService] Gift card found:', { 
        id: giftCard.id, 
        code: giftCard.code,
        status: giftCard.status 
      });
      return giftCard;
    } catch (error) {
      console.error('❌ [GiftCardService] Error in getGiftCardById:', {
        giftCardId: id,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw await ErrorHandler.handleError(error, {
        service: 'gift-card',
        operation: 'getGiftCardById',
        giftCardId: id,
      });
    }
  }

  /**
   * Get gift card by code
   */
  static async getGiftCardByCode(code: string) {
    try {
      console.log('🔍 [GiftCardService] Fetching gift card by code:', code);
      
      const giftCard = await prisma.gift_card.findUnique({
        where: { code },
      }).catch((dbError) => {
        console.error('💥 [DATABASE ERROR] Failed to fetch gift card by code:', {
          error: dbError.message,
          code: dbError.code,
          meta: dbError.meta,
          giftCardCode: code,
          timestamp: new Date().toISOString(),
          operation: 'prisma.gift_card.findUnique'
        });
        throw dbError;
      });

      if (!giftCard) {
        console.warn('⚠️ [GiftCardService] Gift card not found in database:', { giftCardCode: code });
        throw new AppError(
          'Gift card not found',
          ErrorType.NOT_FOUND,
          ErrorSeverity.MEDIUM,
          404,
          true,
          { giftCardCode: code }
        );
      }

      console.log('✅ [GiftCardService] Gift card found:', { 
        id: giftCard.id, 
        code: giftCard.code,
        status: giftCard.status 
      });
      return giftCard;
    } catch (error) {
      console.error('❌ [GiftCardService] Error in getGiftCardByCode:', {
        giftCardCode: code,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw await ErrorHandler.handleError(error, {
        service: 'gift-card',
        operation: 'getGiftCardByCode',
        giftCardCode: code,
      });
    }
  }

  /**
   * Redeem gift card
   */
  static async redeemGiftCard(code: string, redemptionAmount?: number) {
    try {
      const giftCard = await this.getGiftCardByCode(code);

      if (Number(giftCard.balance) <= 0) {
        throw new AppError(
          'Gift card has already been fully redeemed',
          ErrorType.VALIDATION,
          ErrorSeverity.MEDIUM,
          400,
          true,
          { giftCardCode: code }
        );
      }

      if (giftCard.status !== 'paid') {
        throw new AppError(
          'Gift card is not paid',
          ErrorType.VALIDATION,
          ErrorSeverity.MEDIUM,
          400,
          true,
          { giftCardCode: code, status: giftCard.status }
        );
      }

      // Update gift card balance
      console.log('💰 [GiftCardService] Updating gift card balance:', {
        code: code,
        currentBalance: giftCard.balance,
        redemptionAmount: redemptionAmount,
        newBalance: redemptionAmount ? Number(giftCard.balance) - redemptionAmount : 0
      });
      
      const updatedGiftCard = await prisma.gift_card.update({
        where: { code },
        data: {
          balance: redemptionAmount ? Number(giftCard.balance) - redemptionAmount : 0,
        },
      }).catch((dbError) => {
        console.error('💥 [DATABASE ERROR] Failed to update gift card balance:', {
          error: dbError.message,
          code: dbError.code,
          meta: dbError.meta,
          giftCardCode: code,
          redemptionAmount: redemptionAmount,
          timestamp: new Date().toISOString(),
          operation: 'prisma.gift_card.update'
        });
        
        if (dbError.code === 'P2025') {
          console.error('🚫 [DATABASE ERROR] Gift card not found for update:', {
            giftCardCode: code,
            cause: dbError.meta?.cause
          });
        }
        
        throw dbError;
      });

      console.log('Gift card redeemed:', {
        code: updatedGiftCard.code,
        amount: updatedGiftCard.amount,
        balance: updatedGiftCard.balance,
      });

      return updatedGiftCard;
    } catch (error) {
      throw await ErrorHandler.handleError(error, {
        service: 'gift-card',
        operation: 'redeemGiftCard',
        giftCardCode: code,
        redemptionAmount,
      });
    }
  }
}
