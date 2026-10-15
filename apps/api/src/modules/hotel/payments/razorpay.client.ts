import { createHmac,timingSafeEqual } from 'node:crypto';
import { HttpStatus,Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DomainException } from '../../../common/errors/domain.exception';
import { ErrorCode } from '../../../common/errors/error-codes';
import type { Environment } from '../../../config/environment';

@Injectable()
export class RazorpayClient {
 constructor(private readonly config:ConfigService<Environment,true>){}
 keyId(){return this.required('RAZORPAY_KEY_ID')}
 async createOrder(input:{amountPaise:number;receipt:string;notes:Record<string,string>}){return this.post('/orders',{amount:input.amountPaise,currency:'INR',receipt:input.receipt,notes:input.notes}) as Promise<{id:string;amount:number;currency:string;status:string}>}
 async refund(paymentId:string,amountPaise:number,notes:Record<string,string>){return this.post(`/payments/${encodeURIComponent(paymentId)}/refund`,{amount:amountPaise,notes}) as Promise<{id:string;amount:number;status:string}>}
 verifyCheckout(orderId:string,paymentId:string,signature:string){return this.verify(`${orderId}|${paymentId}`,signature,this.required('RAZORPAY_KEY_SECRET'))}
 verifyWebhook(raw:Buffer,signature:string){return this.verify(raw,signature,this.required('RAZORPAY_WEBHOOK_SECRET'))}
 private verify(value:string|Buffer,signature:string,secret:string){const expected=createHmac('sha256',secret).update(value).digest('hex');return signature.length===expected.length&&timingSafeEqual(Buffer.from(signature),Buffer.from(expected));}
 private required(key:'RAZORPAY_KEY_ID'|'RAZORPAY_KEY_SECRET'|'RAZORPAY_WEBHOOK_SECRET'){const value=this.config.get(key,{infer:true});if(!value)throw new DomainException(ErrorCode.PAYMENT_FAILED,`${key} is not configured`,HttpStatus.SERVICE_UNAVAILABLE);return value;}
 private async post(path:string,body:unknown){const auth=Buffer.from(`${this.required('RAZORPAY_KEY_ID')}:${this.required('RAZORPAY_KEY_SECRET')}`).toString('base64');let response:Response;try{response=await fetch(`https://api.razorpay.com/v1${path}`,{method:'POST',headers:{Authorization:`Basic ${auth}`,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(15_000)});}catch{throw new DomainException(ErrorCode.PAYMENT_FAILED,'Payment gateway is unavailable',HttpStatus.BAD_GATEWAY);}const payload=await response.json() as Record<string,unknown>;if(!response.ok)throw new DomainException(ErrorCode.PAYMENT_FAILED,'Payment gateway rejected the request',HttpStatus.BAD_GATEWAY,{provider:payload});return payload;}
}
