import { ConfigService } from '@nestjs/config';
export interface PushPayload {
    title: string;
    body: string;
    data?: Record<string, string>;
    imageUrl?: string;
}
export declare class PushNotificationService {
    private readonly config;
    private readonly logger;
    private readonly isConfigured;
    private messaging;
    constructor(config: ConfigService);
    sendToDevice(fcmToken: string, payload: PushPayload): Promise<boolean>;
    sendToMultipleDevices(fcmTokens: string[], payload: PushPayload): Promise<{
        successCount: number;
        failureCount: number;
    }>;
    sendToTopic(topic: string, payload: PushPayload): Promise<boolean>;
    subscribeToTopic(fcmToken: string, topic: string): Promise<void>;
    unsubscribeFromTopic(fcmToken: string, topic: string): Promise<void>;
}
