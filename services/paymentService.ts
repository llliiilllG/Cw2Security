import { loggerService } from './loggerService';

// This service simulates a Stripe Payment Intent flow.
export const paymentService = {
  /**
   * Simulates processing a payment with a credit card.
   */
  processPayment: async (amount: number, userId?: string, currency: string = 'usd'): Promise<{ success: boolean; transactionId: string }> => {
    console.log(`Processing payment of ${amount} ${currency}...`);
    
    // Simulate network latency (1.5s - 3s)
    await new Promise(resolve => setTimeout(resolve, 1500 + Math.random() * 1500));
    
    // Simulate 95% success rate
    const isSuccess = Math.random() > 0.05;
    
    if (isSuccess) {
      const txId = `pi_${Math.random().toString(36).substr(2, 9)}_secret_${Math.random().toString(36).substr(2, 9)}`;
      loggerService.log('PURCHASE', `Payment successful: ${amount} ${currency}. TX: ${txId}`, userId);
      return {
        success: true,
        transactionId: txId
      };
    } else {
      loggerService.log('PURCHASE', `Payment declined: ${amount} ${currency}`, userId);
      throw new Error("Card declined. Please check your details and try again.");
    }
  }
};
