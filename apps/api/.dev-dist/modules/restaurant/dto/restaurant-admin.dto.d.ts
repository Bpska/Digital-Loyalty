declare class ModifierDto {
    name: string;
    priceDelta: string;
    ingredientVariantId?: string;
    ingredientQty?: string;
}
export declare class CreateModifierGroupDto {
    name: string;
    selectionMode: 'SINGLE' | 'MULTIPLE';
    minSelections: number;
    maxSelections: number;
    isRequired: boolean;
    modifiers: ModifierDto[];
}
declare class RecipeLineDto {
    ingredientVariantId: string;
    unitId: string;
    quantity: string;
    wastagePct?: string;
}
export declare class UpsertRecipeDto {
    itemId: string;
    yieldQuantity: string;
    lines: RecipeLineDto[];
}
export declare class AttachModifierGroupDto {
    groupId: string;
    sortOrder?: number;
}
export declare class TransferTableDto {
    targetTableId: string;
}
export declare class MergeSessionDto {
    sourceSessionId: string;
}
export {};
