import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs';

/**
 * AwsQueueService
 * Minimal wrapper around AWS SQS to publish gift card information
 * without impacting the main webhook flow if the queue is unavailable.
 */
export class AwsQueueService {
  private static client: SQSClient | null = null;

  /**
   * Get or initialize the SQS client.
   */
  private static getClient(): SQSClient {
    if (!this.client) {
      const region = process.env.AWS_REGION || 'us-east-1';
      this.client = new SQSClient({ region });
    }
    return this.client;
  }

  /**
   * Sends gift card information to the configured AWS SQS queue.
   * This method logs errors but does not throw to avoid failing webhook processing.
   */
  static async sendGiftCardInfo(giftCard: {
    id: string;
    code?: string | null;
    storeId?: number | null;
    amount: number;
    recipientName?: string | null;
    recipientEmail?: string | null;
    recipientPhone?: string | null;
    senderName?: string | null;
    senderEmail?: string | null;
    senderPhone?: string | null;
    personalMessage?: string | null;
    paymentIntentId?: string | null;
    createdAt?: string | Date | null;
    organizationId?: string | null;
    giftCardUrl?: string | null;
  }) {
    const queueUrl = process.env.AWS_SQS_QUEUE_URL;

    if (!queueUrl) {
      console.warn('⚠️ [AWS SQS] AWS_SQS_QUEUE_URL is not set. Skipping queue publish.');
      return { success: false, error: 'MissingQueueUrl' } as const;
    }

    // Normalize createdAt to ISO string
    const createdAtIso = giftCard.createdAt
      ? (giftCard.createdAt instanceof Date
          ? giftCard.createdAt.toISOString()
          : new Date(giftCard.createdAt).toISOString())
      : new Date().toISOString();

    const payload = {
      type: 'gift-card',
      timestamp: new Date().toISOString(),
      giftCard: {
        ...giftCard,
        createdAt: createdAtIso,
      },
    };

    const client = this.getClient();
    const command = new SendMessageCommand({
      QueueUrl: queueUrl,
      MessageBody: JSON.stringify(payload),
    });

    try {
      const response = await client.send(command);
      console.log('📤 [AWS SQS] Gift card info published:', {
        messageId: response.MessageId,
        giftCardId: giftCard.id,
      });
      return { success: true, messageId: response.MessageId } as const;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('❌ [AWS SQS] Failed to publish gift card info:', {
        errorMessage: message,
        giftCardId: giftCard.id,
      });
      return { success: false, error: message } as const;
    }
  }
}