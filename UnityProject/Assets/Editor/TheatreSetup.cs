using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;

namespace LanternTheatre.Editor
{
    [InitializeOnLoad]
    internal static class TheatreSetup
    {
        internal const string ScenePath = "Assets/Scenes/LongPavilion.unity";

        static TheatreSetup() { EditorApplication.delayCall += Configure; }

        [MenuItem("灯影录/配置排练场")]
        private static void Configure()
        {
            if (EditorApplication.isPlayingOrWillChangePlaymode) return;
            if (GraphicsSettings.defaultRenderPipeline == null)
            {
                var pipeline = AssetDatabase.LoadAssetAtPath<RenderPipelineAsset>("Assets/TheatrePipeline.asset");
                if (pipeline != null) GraphicsSettings.defaultRenderPipeline = pipeline;
            }
            if (EditorSceneManager.playModeStartScene == null)
                EditorSceneManager.playModeStartScene = AssetDatabase.LoadAssetAtPath<SceneAsset>(ScenePath);
        }
    }
}
