export declare class CreateBranchDto {
    latitude?: number;
    longitude?: number;
    name: string;
    code: string;
    phone?: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    postalCode: string;
    geofenceRadiusMeters?: number;
    isPrimary?: boolean;
    /**
     * Rich page content for the customer-facing HeyLane Place page.
     * Stored as free-form JSON so the shape can evolve without migrations.
     * Shape: { tagline, description, logoUrl, coverPhotos[], openingHours{}, website, instagram, tags[], featuredQuote, replyInChat, offerText, offerPrice, categoryIcon }
     */
    metadata?: Record<string, unknown>;
}
