import { Joi, celebrate } from 'celebrate'
import { Types } from 'mongoose'
import { PaymentType, StatusType } from '../constants/order'

// eslint-disable-next-line no-useless-escape
export const phoneRegExp = /^\+?[0-9\s()-]{7,20}$/

export { PaymentType } from '../constants/order'

// валидация id
export const validateOrderBody = celebrate({
    body: Joi.object()
        .keys({
            items: Joi.array()
                .items(
                    Joi.string()
                        .pattern(/^[0-9a-fA-F]{24}$/)
                        .messages({
                            'string.pattern.base': 'Невалидный id товара',
                        })
                )
                .min(1)
                .max(50)
                .required()
                .messages({
                    'array.min': 'Добавьте хотя бы один товар',
                    'array.max': 'В заказе не может быть больше 50 товаров',
                    'any.required': 'Не указаны товары',
                }),

            payment: Joi.string()
                .valid(...Object.values(PaymentType))
                .required(),

            email: Joi.string().trim().lowercase().email().max(254).required(),

            phone: Joi.string().pattern(phoneRegExp).min(7).max(20).required(),

            address: Joi.string().trim().min(1).max(200).required(),

            total: Joi.number().min(0).max(Number.MAX_SAFE_INTEGER).required(),

            comment: Joi.string().max(1000).allow('').optional(),
        })
        .unknown(false),
})

// валидация товара.
// name и link - обязательные поля, name - от 2 до 30 символов, link - валидный url
export const validateProductBody = celebrate({
    body: Joi.object()
        .keys({
            title: Joi.string().trim().min(2).max(30).required(),

            image: Joi.object()
                .keys({
                    fileName: Joi.string()
                        .pattern(
                            /^\/[a-zA-Z0-9_-]+\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(png|jpg|gif)$/i
                        )
                        .required(),
                    originalName: Joi.string().max(255).required(),
                })
                .required()
                .unknown(false),

            category: Joi.string().trim().min(1).max(50).required(),

            description: Joi.string().max(5000).required(),

            price: Joi.number().min(0).max(Number.MAX_SAFE_INTEGER).allow(null),
        })
        .unknown(false),
})

export const validateProductUpdateBody = celebrate({
    body: Joi.object()
        .keys({
            title: Joi.string().trim().min(2).max(30),

            image: Joi.object()
                .keys({
                    fileName: Joi.string()
                        .pattern(
                            /^\/[a-zA-Z0-9_-]+\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(png|jpg|gif)$/i
                        )
                        .required(),
                    originalName: Joi.string().max(255).required(),
                })
                .unknown(false),

            category: Joi.string().trim().min(1).max(50),

            description: Joi.string().max(5000),

            price: Joi.number().min(0).max(Number.MAX_SAFE_INTEGER).allow(null),
        })
        .min(1)
        .unknown(false),
})

export const validateObjId = celebrate({
    params: Joi.object().keys({
        productId: Joi.string()
            .required()
            .custom((value, helpers) => {
                if (Types.ObjectId.isValid(value)) {
                    return value
                }
                return helpers.message({ any: 'Невалидный id' })
            }),
    }),
})

export const validateUserBody = celebrate({
    body: Joi.object()
        .keys({
            name: Joi.string().trim().min(2).max(30),
            password: Joi.string().min(6).max(128).required().messages({
                'string.empty': 'Поле "password" должно быть заполнено',
                'string.min': 'Минимальная длина пароля - 6 символов',
                'string.max': 'Максимальная длина пароля - 128 символов',
            }),
            email: Joi.string()
                .trim()
                .lowercase()
                .max(254)
                .required()
                .email()
                .messages({
                    'string.empty': 'Поле "email" должно быть заполнено',
                    'string.max': 'Максимальная длина email - 254 символа',
                    'string.email': 'Укажите корректный email',
                }),
        })
        .unknown(false),
})

export const validateAuthentication = celebrate({
    body: Joi.object()
        .keys({
            email: Joi.string()
                .trim()
                .lowercase()
                .max(254)
                .required()
                .email()
                .messages({
                    'string.empty': 'Поле "email" должно быть заполнено',
                    'string.email': 'Укажите корректный email',
                    'string.max': 'Максимальная длина email - 254 символа',
                }),
            password: Joi.string().min(1).max(128).required().messages({
                'string.empty': 'Поле "password" должно быть заполнено',
                'string.max': 'Максимальная длина пароля - 128 символов',
            }),
        })
        .unknown(false),
})

export const validateCustomerId = celebrate({
    params: Joi.object().keys({
        id: Joi.string()
            .pattern(/^[0-9a-fA-F]{24}$/)
            .required()
            .messages({
                'string.pattern.base': 'Невалидный id пользователя',
            }),
    }),
})

export const validateCustomerUpdateBody = celebrate({
    body: Joi.object()
        .keys({
            name: Joi.string().trim().min(2).max(30),
            email: Joi.string().trim().lowercase().email().max(254),
            phone: Joi.string().pattern(phoneRegExp).min(7).max(20),
        })
        .min(1)
        .unknown(false),
})

// Проверка номера заказа
export const validateOrderNumber = celebrate({
    params: Joi.object().keys({
        orderNumber: Joi.string()
            .pattern(/^[1-9]\d{0,14}$/)
            .required()
            .messages({
                'string.pattern.base': 'Некорректный номер заказа',
            }),
    }),
})

// Проверка ID заказа при удалении
export const validateOrderId = celebrate({
    params: Joi.object().keys({
        id: Joi.string()
            .pattern(/^[0-9a-fA-F]{24}$/)
            .required()
            .messages({
                'string.pattern.base': 'Некорректный id заказа',
            }),
    }),
})

// Проверка изменения статуса заказа
export const validateOrderUpdateBody = celebrate({
    body: Joi.object()
        .keys({
            status: Joi.string()
                .valid(...Object.values(StatusType))
                .required(),
        })
        .unknown(false),
})

export const validateOrderQuery = celebrate({
    query: Joi.object()
        .keys({
            page: Joi.number().integer().min(1).max(2_147_483_647),

            limit: Joi.number().integer().min(1).max(Number.MAX_SAFE_INTEGER),

            sortField: Joi.string()
                .valid('orderNumber', 'status', 'totalAmount', 'createdAt')
                .default('createdAt'),

            sortOrder: Joi.string().valid('asc', 'desc').default('desc'),

            status: Joi.string().valid(...Object.values(StatusType)),

            totalAmountFrom: Joi.number().min(0).max(Number.MAX_SAFE_INTEGER),

            totalAmountTo: Joi.number().min(0).max(Number.MAX_SAFE_INTEGER),

            orderDateFrom: Joi.date().iso(),
            orderDateTo: Joi.date().iso(),

            search: Joi.string().trim().max(100).allow(''),
        })
        .unknown(false),
})

export const validateCustomerQuery = celebrate({
    query: Joi.object()
        .keys({
            page: Joi.number().integer().min(1).max(2_147_483_647),
            limit: Joi.number().integer().min(1).max(Number.MAX_SAFE_INTEGER),
            sortField: Joi.string()
                .valid(
                    'name',
                    'email',
                    'createdAt',
                    'lastOrderDate',
                    'totalAmount',
                    'orderCount'
                )
                .default('createdAt'),

            sortOrder: Joi.string().valid('asc', 'desc').default('desc'),

            registrationDateFrom: Joi.date().iso(),
            registrationDateTo: Joi.date().iso(),

            lastOrderDateFrom: Joi.date().iso(),
            lastOrderDateTo: Joi.date().iso(),

            totalAmountFrom: Joi.number().min(0).max(Number.MAX_SAFE_INTEGER),

            totalAmountTo: Joi.number().min(0).max(Number.MAX_SAFE_INTEGER),

            orderCountFrom: Joi.number()
                .integer()
                .min(0)
                .max(Number.MAX_SAFE_INTEGER),

            orderCountTo: Joi.number()
                .integer()
                .min(0)
                .max(Number.MAX_SAFE_INTEGER),

            search: Joi.string().trim().max(100).allow(''),
        })
        .unknown(false),
})
