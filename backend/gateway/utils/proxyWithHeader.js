import proxy from "express-http-proxy"

export const proxyWithHeader=(serviceUrl,options={})=>{
    return proxy(serviceUrl,{
        ...options,
        proxyReqOptDecorator:(proxyReqOpts,srcReq)=>{
            const userId=srcReq.user?.userId ?? srcReq.user?.userid
            if(userId){
                proxyReqOpts.headers["x-user-id"]=userId
            }
            return proxyReqOpts
        }
    })
}
