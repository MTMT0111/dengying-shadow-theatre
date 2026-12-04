Shader "LanternTheatre/InkPaper"
{
    Properties { _Color ("Pigment", Color) = (1,1,1,1) }
    SubShader
    {
        Tags { "RenderPipeline"="UniversalPipeline" "RenderType"="Opaque" }
        Pass
        {
            Cull Off
            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment Frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            CBUFFER_START(UnityPerMaterial)
            float4 _Color;
            CBUFFER_END
            struct Varyings { float4 positionCS : SV_POSITION; float2 paper : TEXCOORD0; };
            Varyings Vert(float3 positionOS : POSITION)
            {
                Varyings output;
                VertexPositionInputs v = GetVertexPositionInputs(positionOS);
                output.positionCS = v.positionCS;
                output.paper = v.positionWS.xy;
                return output;
            }
            half4 Frag(Varyings input) : SV_Target
            {
                float2 grain = floor(input.paper * float2(74, 181));
                float fibre = frac(sin(dot(grain, float2(127.1, 311.7))) * 43758.55);
                return half4(_Color.rgb * lerp(.91, 1.02, fibre), 1);
            }
            ENDHLSL
        }
    }
}
