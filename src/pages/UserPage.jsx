import { useState, useEffect } from 'react';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, addDoc, doc, onSnapshot } from 'firebase/firestore';
import { storage, db } from '../firebaseConfig';

// 이미지 리사이즈 & 압축 (업로드 속도 최우선 설정)
// maxSize: 긴 변 기준 최대 800px, quality: 0.5 (사람이 보기엔 충분, 업로드는 훨씬 빠르게)
const compressImage = (file, maxSize = 800, quality = 0.5) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const reader = new FileReader();

    reader.onload = (e) => {
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        let { width, height } = img;

        // 긴 변 기준으로 리사이즈
        if (width > height && width > maxSize) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else if (height >= width && height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }

        canvas.width = width;
        canvas.height = height;

        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('이미지 압축 실패'));
              return;
            }
            resolve(blob);
          },
          'image/jpeg',
          quality
        );
      };

      img.onerror = () => reject(new Error('이미지 로딩 실패'));
      img.src = e.target.result;
    };

    reader.onerror = () => reject(new Error('파일 읽기 실패'));
    reader.readAsDataURL(file);
  });
};

function UserPage() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [requestId, setRequestId] = useState(null);
  const [requestStatus, setRequestStatus] = useState(null);
  const [nutritionData, setNutritionData] = useState(null);

  // 파일 선택 핸들러
  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // 사진 업로드 및 요청 생성
  const handleUpload = async () => {
    if (!selectedFile) {
      alert('사진을 선택해주세요.');
      return;
    }

    setUploading(true);
    try {
      // 업로드 전에 이미지 압축 (용량 줄여서 업로드 속도 개선)
      const originalSizeMb = (selectedFile.size / (1024 * 1024)).toFixed(2);
      let uploadFile = selectedFile;

      try {
        uploadFile = await compressImage(selectedFile);
        const compressedSizeMb = (uploadFile.size / (1024 * 1024)).toFixed(2);
        console.log(`이미지 압축 완료: ${originalSizeMb}MB -> ${compressedSizeMb}MB`);
      } catch (err) {
        console.warn('이미지 압축 실패, 원본으로 업로드합니다.', err);
      }

      // Firebase Storage에 이미지 업로드
      const timestamp = Date.now();
      const fileName = `food-images/${timestamp}_${selectedFile.name}`;
      const storageRef = ref(storage, fileName);
      await uploadBytes(storageRef, uploadFile);
      const imageUrl = await getDownloadURL(storageRef);

      // Firestore에 요청 문서 생성
      const docRef = await addDoc(collection(db, 'requests'), {
        imageUrl,
        fileName,
        status: 'pending', // pending, completed
        createdAt: new Date(),
        nutritionData: null,
        adminResponse: null
      });

      setRequestId(docRef.id);
      setRequestStatus('pending');
    } catch (error) {
      console.error('업로드 오류:', error);
      alert('업로드 중 오류가 발생했습니다.');
    } finally {
      setUploading(false);
    }
  };

  // 실시간 요청 상태 확인
  useEffect(() => {
    if (!requestId) return;

    const unsubscribe = onSnapshot(
      doc(db, 'requests', requestId),
      (docSnapshot) => {
        if (docSnapshot.exists()) {
          const data = docSnapshot.data();
          setRequestStatus(data.status);
          if (data.status === 'completed' && data.nutritionData) {
            setNutritionData(data.nutritionData);
          }
        }
      },
      (error) => {
        console.error('실시간 업데이트 오류:', error);
      }
    );

    return () => unsubscribe();
  }, [requestId]);

  // 새 요청 시작
  const handleNewRequest = () => {
    setSelectedFile(null);
    setPreview(null);
    setRequestId(null);
    setRequestStatus(null);
    setNutritionData(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl shadow-2xl p-8 md:p-10 border border-gray-100">
          <div className="text-center mb-8">
            <h1 className="text-5xl font-extrabold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-3">
              DR.DANG
            </h1>
            <p className="text-lg text-gray-600">
              음식 사진을 업로드하여 영양 분석을 받아보세요
            </p>
            <div className="mt-4 flex items-center justify-center gap-2 text-sm text-gray-500">
              <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>빠른 분석 • 정확한 결과</span>
            </div>
          </div>

          {!requestId ? (
            <div className="space-y-6">
              {/* 파일 선택 영역 */}
              <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 md:p-12 text-center hover:border-indigo-400 hover:bg-indigo-50/50 transition-all duration-300 group">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="file-upload"
                />
                <label
                  htmlFor="file-upload"
                  className="cursor-pointer flex flex-col items-center"
                >
                  {preview ? (
                    <div className="relative w-full">
                      <img
                        src={preview}
                        alt="미리보기"
                        className="max-w-full max-h-80 rounded-xl mb-4 mx-auto shadow-lg"
                      />
                      <div className="absolute top-2 right-2 bg-white rounded-full p-2 shadow-md">
                        <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="w-20 h-20 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                        <svg
                          className="w-10 h-10 text-indigo-600"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                      </div>
                      <p className="text-gray-700 font-medium mb-1 text-lg">
                        클릭하여 사진을 선택하세요
                      </p>
                      <p className="text-sm text-gray-500">
                        JPG, PNG, GIF 형식 지원
                      </p>
                    </>
                  )}
                </label>
              </div>

              {/* 업로드 버튼 */}
              <button
                onClick={handleUpload}
                disabled={!selectedFile || uploading}
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-4 px-6 rounded-xl font-semibold hover:from-indigo-700 hover:to-purple-700 disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:transform-none flex items-center justify-center gap-2"
              >
                {uploading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    <span>업로드 중...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    <span>사진 업로드 및 분석 요청</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* 요청 상태 표시 */}
              {requestStatus === 'pending' && (
                <div className="text-center py-12">
                  <div className="relative inline-block mb-6">
                    <div className="animate-spin rounded-full h-16 w-16 border-4 border-indigo-200 border-t-indigo-600"></div>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <svg className="w-8 h-8 text-indigo-600 animate-pulse" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                        <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-xl font-semibold text-gray-800 mb-2">
                    분석 진행 중...
                  </p>
                  <p className="text-gray-600">
                    관리자가 영양 분석을 진행하고 있습니다
                  </p>
                  <p className="text-sm text-gray-500 mt-2">
                    잠시만 기다려주세요
                  </p>
                </div>
              )}

              {requestStatus === 'completed' && nutritionData && (
                <div className="space-y-6 animate-fade-in">
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200 rounded-2xl p-6 shadow-lg">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <h2 className="text-2xl font-bold text-green-800">
                        영양 분석 결과
                      </h2>
                    </div>
                    <div className="space-y-4 mb-4">
                      <div className="bg-white rounded-xl p-4 shadow-sm">
                        <div className="text-sm text-gray-600 mb-1">혈당 증감 예상치</div>
                        <div className="text-2xl font-bold text-red-600">
                          {nutritionData.calories ? (nutritionData.calories > 0 ? '+' : '') + nutritionData.calories : 'N/A'}
                          <span className="text-sm text-gray-500 ml-1">mg/dL</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="bg-white rounded-xl p-4 shadow-sm">
                          <div className="text-sm text-gray-600 mb-1">탄수화물</div>
                          <div className="text-xl font-bold text-blue-600">
                            {nutritionData.carbs || 'N/A'}
                            <span className="text-xs text-gray-500 ml-1">g</span>
                          </div>
                        </div>
                        <div className="bg-white rounded-xl p-4 shadow-sm">
                          <div className="text-sm text-gray-600 mb-1">단백질</div>
                          <div className="text-xl font-bold text-purple-600">
                            {nutritionData.protein || 'N/A'}
                            <span className="text-xs text-gray-500 ml-1">g</span>
                          </div>
                        </div>
                        <div className="bg-white rounded-xl p-4 shadow-sm">
                          <div className="text-sm text-gray-600 mb-1">지방</div>
                          <div className="text-xl font-bold text-pink-600">
                            {nutritionData.fat || 'N/A'}
                            <span className="text-xs text-gray-500 ml-1">g</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    {nutritionData.notes && (
                      <div className="mt-4 pt-4 border-t border-green-200 bg-white rounded-lg p-4">
                        <div className="flex items-start gap-2">
                          <svg className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          <div>
                            <p className="font-semibold text-gray-800 mb-1">음식 섭취 가이드</p>
                            <p className="text-sm text-gray-700 whitespace-pre-line">{nutritionData.notes}</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                  <button
                    onClick={handleNewRequest}
                    className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-4 px-6 rounded-xl font-semibold hover:from-indigo-700 hover:to-purple-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 flex items-center justify-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    새로운 분석 요청하기
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default UserPage;

