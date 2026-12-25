import { searchtool } from "../config/tavily.js"


export const searchAgent=async (state)=>{
    try{
        const results=await searchtool?.invoke(
            {query:state.prompt
                
            })
            return {
                ...state,
                searchResults:results?.results?.length ? results : null,
                images:results?.images || []
            }

    }
    catch{
        return {
        ...state,
        searchResults:null,
        images:[]

        }
       
        
    }
}
