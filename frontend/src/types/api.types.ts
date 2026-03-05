export interface ApiResponse<T> {
    success: boolean
    message: string
    data: T
    meta?: PaginationMeta
}

export interface ApiErrorResponse {
    success: false
    message: string
    errors?: Array<{ field: string; message: string }>
}

export interface PaginationMeta {
    page: number
    limit: number
    total: number
    totalPages: number
}

export interface PaginationParams {
    page?: number
    limit?: number
}
