/** Public owner-provided presentation fields only; never replace checkout price. */
export declare function customerMenuDetails(details: Record<string, unknown>, item: {
    mrp?: unknown;
    brand?: string | null;
    isVeg?: boolean | null;
    isSwitchEligible?: boolean;
    switchApproved?: boolean;
    switchPros?: unknown;
}): {
    servingSize: string;
    unit: string;
    itemType: string;
    foodPreference: string;
    ingredients: string[];
    customizations: string[];
    availableChannels: string[];
    dietaryTags: string[];
    galleryImages: string[];
    mrp: number | null;
    sellingPrice: number | null;
    discountedPrice: number | null;
    brand: string;
};
