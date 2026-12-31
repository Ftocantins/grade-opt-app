
# What are the files in docs folder?

## Architecture
1. decisions and shared_contracts: implemented together with the prd (as recommended by GPT when created the PRDs)
2. GradeLeve_Ultimate_Architecture_Map: created using GradeLeve_Consolidacao_Jornada_Usuario.md and project memories about the concepts and goals of the web app. 

## PRDs
chat used for the files: https://chatgpt.com/g/g-p-69b9e63de7dc81919969ae5236450c04-dev-scheduling/c/6b313ab9-09e8-83af-ae67-a9720e60020d

1. memory_prd: created in the same chat of the PRDs, so we can track the PRDs building (helps to preserve the context and prevent hallucinations)
2. PRDs: created with a prompt designed by GEMINI (pasted below) and using WIREFLOWS + GradeLeve_Ultimate_Architecture_Map as input for the context (also asked in GPT inside the project). Only PRDs 01 and 02 were created, so the rest of PRDs could be created by codex following the PRD_INDEX and the current step of the development. This was a recommendation from ChatGPT, so the context of the development can actually be inserted in the following PRDs, translating the real necessities instead of predict the entire development at once.
3. PRD_INDEX: this file was creted to maintain a basis for the PRDs production, so codex we can maintain a general strategy of development while we create the objective strategy step-by-step during development. I chose to create to PRDs at once, but tasks are done individually for each PRDs so far. It seems to be an optimal way since codex plan mode divided like this.

## Product
1. GradeLeve_Consolidacao_Jornada_Usuario: created with a collection of chats (by voice), where I discussed ideas of screens and the user journeuy along the app. Extremelly efffective as my comments were saved and optimized by the agent along the chat. 
2. WIREFLOW: created after the development of the frontend by GEMINI (using my GradeLeve_Consolidacao_Jornada_Usuario and my consolidadeted doc for the project App_Agendamento_v002). The wireflow was created asking codex to create a wireflow with a personalized prompt, so codex check the frontend in the repo and the document GradeLeve_Consolidacao_Jornada_Usuario to build it.   
3. App_Agendamento_v002: an updated version of App_Agendamento_v001, created with App_Agendamento_v001 and the GradeLeve_Consolidacao_Jornada_Usuario. 
4. App_Agendamento_v001: created using research and inputing ideas in the chatGPT project.  

## Style
1. style01 and style02: copied from the website []
2. style01_personalised: style01 document merged with GradeLeve_Consolidacao_Jornada_Usuario to create a personalised style, coonsidering the context of the web app. 


