export declare class CategoryDetailsDto {
    code?: string;
    icon?: string;
    image?: string;
    description?: string;
    displayOrder?: number;
    availableChannels?: string[];
}
export declare class CategoryDto {
    name: string;
    parentId?: string | null;
    isActive?: boolean;
    details?: CategoryDetailsDto;
}
